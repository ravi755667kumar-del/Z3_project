import { NextResponse } from "next/server";
import { generateAgentDraftOrReply } from "@/lib/ai";
import { formatEventTimeRange } from "@/lib/calendar-utils";
import {
  createCalendarEvent,
  createGmailDraft,
  createGoogleDoc,
  createMeetSpace,
  getGwsAuthStatus,
  GWS_FULL_LOGIN_COMMAND,
  GwsError,
  listCalendarEvents,
  listGoogleDocs,
  sendGmailDraft,
} from "@/lib/gws";
import {
  CalendarEventRecord,
  EmailThreadRecord,
  readFlowstateData,
  recordActivityHistory,
  updateFlowstateData,
} from "@/lib/store";

interface AgentRequestBody {
  prompt?: string;
  tools?: Record<string, boolean>;
}

function formatShortTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

async function buildLiveContext(tools: Record<string, boolean>): Promise<string> {
  const sections: string[] = [];

  if (tools.Calendar !== false) {
    const cal = await listCalendarEvents(3);
    if (cal.events.length > 0) {
      const lines = cal.events.slice(0, 5).map(
        (ev) => `- ${ev.summary} (${ev.start}${ev.meetLink ? `, Meet: ${ev.meetLink}` : ""})`
      );
      sections.push(`Upcoming Calendar & Meet events:\n${lines.join("\n")}`);
    }
  }

  if (tools.Drive !== false) {
    const docsRes = await listGoogleDocs(5);
    if (docsRes.docs.length > 0) {
      const lines = docsRes.docs.slice(0, 5).map(
        (d) => `- ${d.name} (${d.webViewLink})`
      );
      sections.push(`Recent Google Docs:\n${lines.join("\n")}`);
    }
  }

  return sections.join("\n\n");
}

export async function POST(request: Request) {
  let body: AgentRequestBody;
  try {
    body = (await request.json()) as AgentRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const prompt = body.prompt?.trim();
  if (!prompt) {
    return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
  }

  const tools = body.tools ?? {};
  const allowedTools = Object.entries(tools)
    .filter(([, enabled]) => enabled)
    .map(([name]) => name);

  const gwsStatus = await getGwsAuthStatus();
  const liveContext =
    gwsStatus.installed && gwsStatus.authenticated
      ? await buildLiveContext(tools).catch(() => "")
      : "";

  const generated = await generateAgentDraftOrReply(prompt, allowedTools, liveContext);
  const store = await readFlowstateData();

  // Handle Google Docs creation action.
  if (generated.docAction?.shouldCreate) {
    if (tools.Docs === false || tools.Drive === false) {
      return NextResponse.json({
        reply: "Docs / Drive tool access is paused. Enable Docs and Drive to create a Google Doc.",
        source: "Tool Access Guard",
        savedDraft: null,
        gwsStatus,
      });
    }
    if (!gwsStatus.installed || !gwsStatus.authenticated || !gwsStatus.services?.docs) {
      return NextResponse.json({
        reply: `Google Docs scope is not authorized yet. Run: ${GWS_FULL_LOGIN_COMMAND}`,
        source: "gws CLI · Docs Setup Required",
        savedDraft: null,
        gwsStatus,
      });
    }
    try {
      const createdDoc = await createGoogleDoc({
        title: generated.docAction.title,
        content: generated.docAction.content,
      });
      await updateFlowstateData((current) => ({
        ...current,
        docs: [
          {
            id: createdDoc.id,
            name: createdDoc.name,
            folder: "Google Docs",
            updated: "Just now",
            summary: generated.docAction!.content.slice(0, 140),
            webViewLink: createdDoc.webViewLink,
            syncState: "gws-synced",
          },
          ...current.docs,
        ],
      }));
      await recordActivityHistory({
        service: "docs",
        action: "Google Doc Created",
        title: createdDoc.name,
        detail: generated.docAction.content.slice(0, 160),
        status: "created",
        linkUrl: createdDoc.webViewLink,
        metadata: { documentId: createdDoc.id, via: "chatbot" },
      });
      return NextResponse.json({
        reply: `Created Google Doc "${createdDoc.name}" via gws CLI.`,
        source: "gws CLI · Google Docs",
        savedDraft: null,
        actionLink: { label: "Open Google Doc ↗", href: createdDoc.webViewLink },
        gwsStatus,
      });
    } catch (err) {
      const msg = err instanceof GwsError ? err.message : "Failed to create Google Doc.";
      return NextResponse.json({
        reply: `Could not create Google Doc: ${msg}`,
        source: "gws CLI · Google Docs",
        savedDraft: null,
        gwsStatus,
      });
    }
  }

  // Handle standalone Google Meet space creation.
  if (generated.meetAction?.shouldCreate) {
    if (tools.Meet === false || tools.Calendar === false) {
      return NextResponse.json({
        reply: "Meet / Calendar tool access is paused. Enable Meet and Calendar to create a Meet link.",
        source: "Tool Access Guard",
        savedDraft: null,
        gwsStatus,
      });
    }
    if (!gwsStatus.installed || !gwsStatus.authenticated) {
      return NextResponse.json({
        reply: `Google Meet is not authenticated yet. Run: ${GWS_FULL_LOGIN_COMMAND}`,
        source: "gws CLI · Meet Setup Required",
        savedDraft: null,
        gwsStatus,
      });
    }
    try {
      const space = await createMeetSpace();
      await updateFlowstateData((current) => ({
        ...current,
        meetSpaces: [
          {
            id: `meet-${Date.now()}`,
            meetingUri: space.meetingUri,
            meetingCode: space.meetingCode,
            createdAt: new Date().toISOString(),
          },
          ...current.meetSpaces,
        ].slice(0, 10),
      }));
      await recordActivityHistory({
        service: "meet",
        action: "Meet Room Created",
        title: space.meetingCode || "Instant Google Meet",
        detail: space.meetingUri,
        status: "created",
        linkUrl: space.meetingUri,
        metadata: { via: "chatbot" },
      });
      return NextResponse.json({
        reply: `Created instant Google Meet room: ${space.meetingUri}`,
        source: "gws CLI · Google Meet",
        savedDraft: null,
        actionLink: { label: "Join Google Meet ↗", href: space.meetingUri },
        gwsStatus,
      });
    } catch (err) {
      const msg = err instanceof GwsError ? err.message : "Failed to create Google Meet link.";
      return NextResponse.json({
        reply: `Could not create Google Meet link: ${msg} (Run: ${GWS_FULL_LOGIN_COMMAND})`,
        source: "gws CLI · Google Meet",
        savedDraft: null,
        gwsStatus,
      });
    }
  }

  // Handle Google Calendar + Meet event creation.
  if (generated.calendarAction?.shouldCreate) {
    if (tools.Calendar === false) {
      return NextResponse.json({
        reply: "Calendar tool access is paused. Enable Calendar to schedule events.",
        source: "Tool Access Guard",
        savedDraft: null,
        gwsStatus,
      });
    }
    if (!gwsStatus.installed || !gwsStatus.authenticated || !gwsStatus.services?.calendar) {
      return NextResponse.json({
        reply: `Google Calendar scope is not authorized yet. Run: ${GWS_FULL_LOGIN_COMMAND}`,
        source: "gws CLI · Calendar Setup Required",
        savedDraft: null,
        gwsStatus,
      });
    }
    try {
      const ev = await createCalendarEvent({
        summary: generated.calendarAction.summary,
        start: generated.calendarAction.startIso,
        end: generated.calendarAction.endIso,
        description: generated.calendarAction.description,
        attendees: generated.calendarAction.attendees,
        withMeet: generated.calendarAction.withMeet ?? true,
      });

      const bookedRecord: CalendarEventRecord = {
        id: ev.id,
        time: formatEventTimeRange(ev.start, ev.end),
        title: ev.summary,
        platform: ev.meetLink ? "Google Meet" : "Google Calendar",
        notes:
          ev.description ||
          (ev.attendees.length > 0
            ? `Attendees: ${ev.attendees.join(", ")}`
            : "Booked via Flowstate AI Chatbot"),
        status: "Booked",
        meetLink: ev.meetLink,
        htmlLink: ev.htmlLink,
        startIso: ev.start,
        endIso: ev.end,
        attendees: ev.attendees,
        booked: true,
        bookedAt: new Date().toISOString(),
        syncState: "gws-synced",
      };

      await updateFlowstateData((current) => ({
        ...current,
        calendarEvents: [
          bookedRecord,
          ...current.calendarEvents.filter((item) => item.id !== bookedRecord.id),
        ],
      }));
      await recordActivityHistory({
        service: "calendar",
        action: "Meeting Booked",
        title: bookedRecord.title,
        detail: `${bookedRecord.time}${bookedRecord.attendees?.length ? ` · ${bookedRecord.attendees.join(", ")}` : ""}`,
        status: "booked",
        linkUrl: bookedRecord.meetLink || bookedRecord.htmlLink,
        metadata: { eventId: bookedRecord.id, via: "chatbot" },
      });

      return NextResponse.json({
        reply: ev.meetLink
          ? `Booked "${ev.summary}" on Google Calendar and added it to Booked Meetings. Meet link: ${ev.meetLink}`
          : `Booked "${ev.summary}" on Google Calendar and added it to Booked Meetings.`,
        source: "gws CLI · Google Calendar & Meet",
        savedDraft: null,
        bookedEvent: bookedRecord,
        actionLink: ev.meetLink
          ? { label: "Join Google Meet ↗", href: ev.meetLink }
          : ev.htmlLink
            ? { label: "Open Calendar Event ↗", href: ev.htmlLink }
            : undefined,
        gwsStatus,
      });
    } catch (err) {
      const msg = err instanceof GwsError ? err.message : "Failed to create Calendar event.";
      return NextResponse.json({
        reply: `Could not schedule Calendar event: ${msg}`,
        source: "gws CLI · Google Calendar",
        savedDraft: null,
        gwsStatus,
      });
    }
  }

  // Handle general replies (no email draft).
  if (!generated.emailDraft?.shouldSave) {
    await recordActivityHistory({
      service: "agent",
      action: "Chatbot Prompt",
      title: prompt.slice(0, 80),
      detail: generated.reply.slice(0, 160),
      status: "replied",
      metadata: {
        source: generated.source,
        via: "chatbot",
        tools: allowedTools,
      },
    });
    return NextResponse.json({
      reply: generated.reply,
      source: generated.source,
      savedDraft: null,
      gwsStatus,
    });
  }

  // Handle Gmail draft creation (save before send).
  if (tools.Gmail === false) {
    return NextResponse.json({
      reply:
        "Gmail tool access is currently paused in the right-hand panel. Enable Gmail so I can save this email draft before sending.",
      source: "Tool Access Guard",
      savedDraft: null,
      gwsStatus,
    });
  }

  const now = new Date();
  const draftToSave = generated.emailDraft;
  let gmailDraftId: string | undefined;
  let gmailMessageId: string | undefined;
  let syncState: "gws-synced" | "local-only" = "local-only";
  let syncNote = "";

  if (gwsStatus.installed && gwsStatus.authenticated && draftToSave.to) {
    try {
      const created = await createGmailDraft({
        to: draftToSave.to,
        subject: draftToSave.subject,
        body: draftToSave.body,
      });
      gmailDraftId = created.draftId;
      gmailMessageId = created.messageId;
      syncState = "gws-synced";
    } catch (err) {
      syncNote =
        err instanceof GwsError
          ? err.message
          : "Could not sync draft to Gmail via gws CLI.";
    }
  } else if (!draftToSave.to) {
    syncNote = "Recipient email missing — add the recipient before sending.";
  } else {
    syncNote = gwsStatus.message;
  }

  let status: "Needs Review" | "Auto-Replied" = "Needs Review";
  let sentAt: string | undefined;
  let replyText = generated.reply;

  if (
    store.settings.autonomy === "auto" &&
    syncState === "gws-synced" &&
    gmailDraftId &&
    draftToSave.to
  ) {
    try {
      const sent = await sendGmailDraft(gmailDraftId);
      gmailMessageId = sent.messageId ?? gmailMessageId;
      status = "Auto-Replied";
      sentAt = new Date().toISOString();
      replyText = `Saved draft first (${gmailDraftId}) and completed sending to ${draftToSave.to} via gws CLI (Full Autopilot).`;
    } catch (err) {
      const sendErr =
        err instanceof GwsError ? err.message : "Auto-send failed; kept as draft.";
      replyText = `Saved draft before sending, but auto-send did not complete: ${sendErr}`;
    }
  } else if (syncState === "gws-synced") {
    replyText = `${generated.reply} Saved in Gmail Drafts (${gmailDraftId}) before sending.`;
  } else {
    replyText = `${generated.reply} Saved locally (${syncNote}).`;
  }

  const record: EmailThreadRecord = {
    id: `draft-${now.getTime()}`,
    to: draftToSave.to,
    sender: draftToSave.to ? `To: ${draftToSave.to}` : "Draft · Recipient needed",
    subject: draftToSave.subject,
    snippet: prompt.slice(0, 140),
    time: formatShortTime(now),
    status,
    draft: draftToSave.body,
    gmailDraftId,
    gmailMessageId,
    syncState,
    createdAt: now.toISOString(),
    sentAt,
  };

  await updateFlowstateData((current) => ({
    ...current,
    threads: [record, ...current.threads],
  }));

  await recordActivityHistory({
    service: "gmail",
    action: status === "Auto-Replied" ? "Email Sent" : "Draft Saved",
    title: record.subject,
    detail: record.to ? `To: ${record.to}` : "Recipient pending review",
    status: status === "Auto-Replied" ? "sent" : "draft",
    linkUrl:
      status === "Auto-Replied" && record.gmailMessageId
        ? `https://mail.google.com/mail/u/0/#all/${record.gmailMessageId}`
        : "/workspace/inbox",
    metadata: {
      threadId: record.id,
      gmailDraftId: record.gmailDraftId,
      gmailMessageId: record.gmailMessageId,
      syncState: record.syncState,
      via: "chatbot",
    },
  });

  return NextResponse.json({
    reply: replyText,
    source: `${generated.source} · ${syncState === "gws-synced" ? "gws CLI" : "Local Draft"}`,
    savedDraft: record,
    gwsStatus,
  });
}
