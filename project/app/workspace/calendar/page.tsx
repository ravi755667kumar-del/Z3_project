"use client";

import { FormEvent, useEffect, useState } from "react";

interface CalendarEventItem {
  id: string;
  time: string;
  title: string;
  platform: string;
  notes: string;
  status: string;
  meetLink?: string;
  htmlLink?: string;
  attendees?: string[];
  booked?: boolean;
  bookedAt?: string;
  syncState?: "gws-synced" | "local-only";
}

interface MeetSpaceItem {
  id: string;
  meetingUri: string;
  meetingCode: string;
  createdAt: string;
}

interface GwsStatusInfo {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  services?: {
    gmail: boolean;
    calendar: boolean;
    docs: boolean;
    drive: boolean;
    meet: boolean;
  };
  message: string;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export default function CalendarPage() {
  const [bookedEvents, setBookedEvents] = useState<CalendarEventItem[]>([]);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [meetSpaces, setMeetSpaces] = useState<MeetSpaceItem[]>([]);
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const [scopeError, setScopeError] = useState<string | null>(null);
  const [loginCommand, setLoginCommand] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [summary, setSummary] = useState("");
  const [startLocal, setStartLocal] = useState("");
  const [endLocal, setEndLocal] = useState("");
  const [attendee, setAttendee] = useState("");
  const [withMeet, setWithMeet] = useState(true);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [creatingMeet, setCreatingMeet] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/calendar")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            bookedEvents?: CalendarEventItem[];
            events?: CalendarEventItem[];
            meetSpaces?: MeetSpaceItem[];
            gwsStatus?: GwsStatusInfo;
            scopeError?: string | null;
            loginCommand?: string;
          } | null
        ) => {
          if (!active) return;
          const now = new Date();
          const defaultStart = new Date(now.getTime() + 60 * 60 * 1000);
          defaultStart.setMinutes(0, 0, 0);
          const defaultEnd = new Date(defaultStart.getTime() + 30 * 60 * 1000);
          setStartLocal((prev) => prev || toLocalDateTimeInput(defaultStart));
          setEndLocal((prev) => prev || toLocalDateTimeInput(defaultEnd));

          if (!data) return;
          if (data.bookedEvents) setBookedEvents(data.bookedEvents);
          if (data.events) setEvents(data.events);
          if (data.meetSpaces) setMeetSpaces(data.meetSpaces);
          if (data.gwsStatus) setGwsStatus(data.gwsStatus);
          setScopeError(data.scopeError ?? null);
          if (data.loginCommand) setLoginCommand(data.loginCommand);
        }
      )
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick]);

  useEffect(() => {
    const onCalendarUpdated = () => setReloadTick((n) => n + 1);
    window.addEventListener("flowstate:calendar-updated", onCalendarUpdated);
    return () => window.removeEventListener("flowstate:calendar-updated", onCalendarUpdated);
  }, []);

  async function handleCreateEvent(e: FormEvent) {
    e.preventDefault();
    if (!summary.trim() || !startLocal || !endLocal || creatingEvent) return;
    setCreatingEvent(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create-event",
          summary: summary.trim(),
          start: new Date(startLocal).toISOString(),
          end: new Date(endLocal).toISOString(),
          attendees: attendee.trim() ? [attendee.trim()] : [],
          withMeet,
        }),
      });
      const data = (await res.json()) as {
        event?: CalendarEventItem;
        error?: string;
        loginCommand?: string;
      };
      if (data.loginCommand) setLoginCommand(data.loginCommand);
      if (!res.ok || !data.event) {
        setFeedback({
          kind: "error",
          text: data.error || "Could not book meeting via gws CLI.",
        });
        return;
      }
      const booked = { ...data.event, booked: true, status: "Booked" };
      setBookedEvents((prev) => [booked, ...prev.filter((ev) => ev.id !== booked.id)]);
      setEvents((prev) => prev.filter((ev) => ev.id !== booked.id));
      setSummary("");
      setAttendee("");
      setFeedback({
        kind: "ok",
        text: booked.meetLink
          ? `Booked! Added to Booked Meetings with Google Meet: ${booked.meetLink}`
          : "Booked! Added to Booked Meetings.",
      });
    } catch {
      setFeedback({ kind: "error", text: "Network error while booking meeting." });
    } finally {
      setCreatingEvent(false);
    }
  }

  async function handleInstantMeet() {
    if (creatingMeet) return;
    setCreatingMeet(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create-meet" }),
      });
      const data = (await res.json()) as {
        meetSpace?: MeetSpaceItem;
        error?: string;
        loginCommand?: string;
      };
      if (data.loginCommand) setLoginCommand(data.loginCommand);
      if (!res.ok || !data.meetSpace) {
        setFeedback({
          kind: "error",
          text: data.error || "Could not create Google Meet link via gws CLI.",
        });
        return;
      }
      setMeetSpaces((prev) => [data.meetSpace!, ...prev]);
      setFeedback({
        kind: "ok",
        text: `Google Meet ready: ${data.meetSpace.meetingUri}`,
      });
    } catch {
      setFeedback({ kind: "error", text: "Network error while creating Meet room." });
    } finally {
      setCreatingMeet(false);
    }
  }

  const calConnected = Boolean(
    gwsStatus?.installed && gwsStatus?.authenticated && gwsStatus?.services?.calendar
  );

  function renderEventCard(ev: CalendarEventItem, isBooked: boolean) {
    return (
      <div
        key={ev.id}
        className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
          isBooked ? "border-[#cde2da] bg-[#f4f8f6]" : "border-[#e4e7e6] bg-white"
        }`}
      >
        <div>
          <span className="text-xs font-bold text-[#267d61]">{ev.time}</span>
          <h3 className="mt-0.5 text-sm font-bold text-[#0a0a0a]">{ev.title}</h3>
          <p className="mt-0.5 text-xs text-[#565b59]">
            {ev.platform} · {ev.notes}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            {ev.meetLink && (
              <a
                href={ev.meetLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#267d61] hover:underline"
              >
                Join Google Meet ↗
              </a>
            )}
            {ev.htmlLink && (
              <a
                href={ev.htmlLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-[#0a0a0a] hover:underline"
              >
                Open in Calendar ↗
              </a>
            )}
          </div>
        </div>
        <span
          className={
            isBooked
              ? "ws-pill shrink-0 !bg-[#267d61] !text-white"
              : ev.status === "In Progress"
                ? "ws-pill ws-pill-dark shrink-0"
                : "ws-pill shrink-0"
          }
        >
          {isBooked ? "✓ Booked" : ev.status}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {scopeError && (
        <div className="ws-card border-[#dce8e3] bg-[#f4f8f6] text-xs text-[#0a0a0a]">
          <strong className="font-semibold text-[#267d61]">Calendar / Meet Scope Needed:</strong>{" "}
          {scopeError}
          {loginCommand && (
            <code className="mt-2 block overflow-x-auto rounded-lg border border-[#d5dbd8] bg-white px-3 py-2 text-[11px]">
              {loginCommand}
            </code>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="ws-card" aria-label="Booked Meetings">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceeed] pb-4">
              <div>
                <span className="ws-kicker">BOOKED</span>
                <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">Booked Meetings</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReloadTick((n) => n + 1)}
                  className="text-xs font-semibold text-[#267d61] hover:underline"
                >
                  Refresh
                </button>
                <span className="ws-pill">{bookedEvents.length} booked</span>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {loading && bookedEvents.length === 0 ? (
                <p className="text-xs text-[#565b59]">Loading booked meetings...</p>
              ) : bookedEvents.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#d5dbd8] bg-[#f9fbfa] p-4 text-xs text-[#565b59]">
                  No booked meetings yet. Book a meeting using the form on the right or ask the AI
                  chatbot — it will appear here immediately.
                </p>
              ) : (
                bookedEvents.map((ev) => renderEventCard(ev, true))
              )}
            </div>
          </section>

          <section className="ws-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceeed] pb-4">
              <div>
                <span className="ws-kicker">GWS CLI · CALENDAR &amp; MEET</span>
                <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">
                  Google Calendar &amp; Meet Schedule
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span className={calConnected ? "ws-pill" : "ws-pill ws-pill-dark"}>
                  {calConnected ? "Calendar Connected" : "Scope Setup Needed"}
                </span>
                <span className="ws-pill">{events.length} events</span>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {loading && events.length === 0 ? (
                <p className="text-xs text-[#565b59]">Loading Google Calendar schedule...</p>
              ) : events.length === 0 ? (
                <p className="text-xs text-[#565b59]">No other upcoming events found.</p>
              ) : (
                events.map((ev) => renderEventCard(ev, false))
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <article className="ws-card">
            <span className="ws-kicker">✳ BOOK VIA GWS CLI</span>
            <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">
              New Calendar &amp; Meet Event
            </h3>
            <form onSubmit={handleCreateEvent} className="mt-3 space-y-2.5">
              <label className="block text-xs font-semibold text-[#565b59]">
                Title
                <input
                  type="text"
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Project Sync with Team"
                  className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-1.5 text-xs font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#565b59]">
                Start
                <input
                  type="datetime-local"
                  required
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-1.5 text-xs font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#565b59]">
                End
                <input
                  type="datetime-local"
                  required
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-1.5 text-xs font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#565b59]">
                Attendee (optional)
                <input
                  type="email"
                  value={attendee}
                  onChange={(e) => setAttendee(e.target.value)}
                  placeholder="colleague@example.com"
                  className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-1.5 text-xs font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
                />
              </label>
              <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#0a0a0a]">
                <input
                  type="checkbox"
                  checked={withMeet}
                  onChange={(e) => setWithMeet(e.target.checked)}
                  className="accent-[#267d61]"
                />
                Attach Google Meet video link
              </label>
              <button
                type="submit"
                disabled={creatingEvent}
                className="ws-btn-teal w-full disabled:opacity-60"
              >
                {creatingEvent ? "Booking..." : "Book Meeting"}
              </button>
            </form>
          </article>

          <article className="ws-card space-y-3">
            <div>
              <span className="ws-kicker">INSTANT GOOGLE MEET</span>
              <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">Create Meet Room</h3>
              <p className="mt-1 text-xs text-[#565b59]">
                Spin up a Google Meet conference URL directly via `gws meet spaces create`.
              </p>
            </div>
            <button
              type="button"
              disabled={creatingMeet}
              onClick={() => void handleInstantMeet()}
              className="ws-btn-outline w-full disabled:opacity-60"
            >
              {creatingMeet ? "Creating Meet..." : "New Instant Google Meet"}
            </button>

            {meetSpaces.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {meetSpaces.slice(0, 3).map((space) => (
                  <a
                    key={space.id}
                    href={space.meetingUri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate rounded-lg border border-[#cde2da] bg-[#f4f8f6] px-3 py-2 text-xs font-semibold text-[#267d61] hover:underline"
                  >
                    {space.meetingUri} ↗
                  </a>
                ))}
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                  feedback.kind === "ok"
                    ? "border-[#cde2da] bg-[#eaf4f0] text-[#267d61]"
                    : "border-[#e5c7c7] bg-[#fdf4f4] text-[#8f2626]"
                }`}
              >
                {feedback.text}
              </div>
            )}
          </article>
        </aside>
      </div>
    </div>
  );
}
