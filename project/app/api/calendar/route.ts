import { NextResponse } from "next/server";
import { connection } from "next/server";
import { formatEventTimeRange } from "@/lib/calendar-utils";
import {
  createCalendarEvent,
  createMeetSpace,
  getGwsAuthStatus,
  GWS_FULL_LOGIN_COMMAND,
  GwsError,
  listCalendarEvents,
  listMeetConferences,
} from "@/lib/gws";
import {
  CalendarEventRecord,
  readFlowstateData,
  recordActivityHistory,
  updateFlowstateData,
} from "@/lib/store";

export async function GET() {
  await connection();
  const [calendarRes, meetRes, store] = await Promise.all([
    listCalendarEvents(30),
    listMeetConferences(6),
    readFlowstateData(),
  ]);

  const remoteEvents: CalendarEventRecord[] = calendarRes.events.map((ev) => ({
    id: ev.id,
    time: formatEventTimeRange(ev.start, ev.end),
    title: ev.summary,
    platform: ev.meetLink ? "Google Meet" : "Google Calendar",
    notes:
      ev.description ||
      (ev.attendees.length > 0
        ? `Attendees: ${ev.attendees.join(", ")}`
        : "Synced from Google Calendar via gws CLI"),
    status: ev.status === "confirmed" ? "Upcoming" : ev.status,
    meetLink: ev.meetLink,
    htmlLink: ev.htmlLink,
    startIso: ev.start,
    endIso: ev.end,
    attendees: ev.attendees,
    syncState: "gws-synced",
  }));

  const remoteById = new Map(remoteEvents.map((ev) => [ev.id, ev]));

  const bookedEvents: CalendarEventRecord[] = store.calendarEvents
    .filter((ev) => ev.booked)
    .map((booked) => {
      const live = remoteById.get(booked.id);
      if (!live) return { ...booked, status: "Booked", booked: true };
      return {
        ...live,
        ...booked,
        meetLink: live.meetLink || booked.meetLink,
        htmlLink: live.htmlLink || booked.htmlLink,
        attendees: live.attendees?.length ? live.attendees : booked.attendees,
        status: "Booked",
        booked: true,
      };
    });

  const bookedIds = new Set(bookedEvents.map((ev) => ev.id));
  const scheduleRemote = remoteEvents.filter((ev) => !bookedIds.has(ev.id));
  const scheduleLocal = store.calendarEvents.filter(
    (ev) => !ev.booked && !bookedIds.has(ev.id) && ev.syncState === "local-only"
  );

  const events = scheduleRemote.length > 0 ? [...scheduleRemote, ...scheduleLocal] : scheduleLocal;

  return NextResponse.json({
    bookedEvents,
    events,
    meetSpaces: store.meetSpaces,
    conferences: meetRes.conferences,
    gwsStatus: calendarRes.status,
    scopeError: calendarRes.error || meetRes.error || null,
    loginCommand: GWS_FULL_LOGIN_COMMAND,
  });
}

interface CalendarPostBody {
  action?: "create-event" | "create-meet";
  summary?: string;
  start?: string;
  end?: string;
  description?: string;
  attendees?: string[];
  withMeet?: boolean;
}

export async function POST(request: Request) {
  let body: CalendarPostBody;
  try {
    body = (await request.json()) as CalendarPostBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const gwsStatus = await getGwsAuthStatus();
  if (!gwsStatus.installed || !gwsStatus.authenticated) {
    return NextResponse.json(
      {
        error: gwsStatus.message,
        loginCommand: GWS_FULL_LOGIN_COMMAND,
        gwsStatus,
      },
      { status: 422 }
    );
  }

  if (body.action === "create-meet") {
    try {
      const space = await createMeetSpace();
      const record = {
        id: `meet-${Date.now()}`,
        meetingUri: space.meetingUri,
        meetingCode: space.meetingCode,
        createdAt: new Date().toISOString(),
      };
      await updateFlowstateData((current) => ({
        ...current,
        meetSpaces: [record, ...current.meetSpaces].slice(0, 10),
      }));
      await recordActivityHistory({
        service: "meet",
        action: "Meet Room Created",
        title: record.meetingCode || "Instant Google Meet",
        detail: record.meetingUri,
        status: "created",
        linkUrl: record.meetingUri,
      });
      return NextResponse.json({ meetSpace: record, gwsStatus });
    } catch (err) {
      const msg =
        err instanceof GwsError
          ? err.message
          : "Could not create Google Meet space via gws CLI.";
      return NextResponse.json(
        {
          error: `${msg} Ensure Meet API is enabled and run: ${GWS_FULL_LOGIN_COMMAND}`,
          loginCommand: GWS_FULL_LOGIN_COMMAND,
          gwsStatus,
        },
        { status: 422 }
      );
    }
  }

  const summary = body.summary?.trim();
  if (!summary || !body.start || !body.end) {
    return NextResponse.json(
      { error: "summary, start, and end are required." },
      { status: 400 }
    );
  }

  try {
    const attendees = (body.attendees ?? []).map((a) => a.trim()).filter(Boolean);
    const created = await createCalendarEvent({
      summary,
      start: body.start,
      end: body.end,
      description: body.description,
      attendees,
      withMeet: Boolean(body.withMeet),
    });

    const record: CalendarEventRecord = {
      id: created.id,
      time: formatEventTimeRange(created.start, created.end),
      title: created.summary,
      platform: created.meetLink ? "Google Meet" : "Google Calendar",
      notes:
        created.description ||
        (created.attendees.length > 0
          ? `Attendees: ${created.attendees.join(", ")}`
          : "Booked via Flowstate gws CLI"),
      status: "Booked",
      meetLink: created.meetLink,
      htmlLink: created.htmlLink,
      startIso: created.start,
      endIso: created.end,
      attendees: created.attendees.length > 0 ? created.attendees : attendees,
      booked: true,
      bookedAt: new Date().toISOString(),
      syncState: "gws-synced",
    };

    await updateFlowstateData((current) => ({
      ...current,
      calendarEvents: [
        record,
        ...current.calendarEvents.filter((ev) => ev.id !== record.id),
      ],
    }));

    await recordActivityHistory({
      service: "calendar",
      action: "Meeting Booked",
      title: record.title,
      detail: `${record.time}${record.attendees?.length ? ` · ${record.attendees.join(", ")}` : ""}`,
      status: "booked",
      linkUrl: record.meetLink || record.htmlLink,
      metadata: { eventId: record.id },
    });

    return NextResponse.json({ event: record, gwsStatus });
  } catch (err) {
    const msg =
      err instanceof GwsError
        ? err.message
        : "Could not create Google Calendar event via gws CLI.";
    return NextResponse.json(
      {
        error: `${msg} Ensure Calendar API is enabled and run: ${GWS_FULL_LOGIN_COMMAND}`,
        loginCommand: GWS_FULL_LOGIN_COMMAND,
        gwsStatus,
      },
      { status: 422 }
    );
  }
}
