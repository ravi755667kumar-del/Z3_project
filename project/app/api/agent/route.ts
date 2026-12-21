import { NextResponse } from "next/server";
import { generateAgentDraftOrReply } from "@/lib/ai";
import {
  createGmailDraft,
  getGwsAuthStatus,
  GwsError,
  sendGmailDraft,
} from "@/lib/gws";
import {
  EmailThreadRecord,
  readFlowstateData,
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

  const gmailEnabled = tools.Gmail !== false;
  const generated = await generateAgentDraftOrReply(prompt, allowedTools);
  const store = await readFlowstateData();
  const gwsStatus = await getGwsAuthStatus();

  if (!generated.emailDraft?.shouldSave) {
    return NextResponse.json({
      reply: generated.reply,
      source: generated.source,
      savedDraft: null,
      gwsStatus,
    });
  }

  if (!gmailEnabled) {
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
    syncNote = "Recipient email missing — add the recipient in Inbox before sending.";
  } else {
    syncNote = gwsStatus.message;
  }

  let status: "Needs Review" | "Auto-Replied" = "Needs Review";
  let sentAt: string | undefined;
  let replyText = generated.reply;

  // Always save draft first; in Full Autopilot, send once the task completes.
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
    replyText = `${generated.reply} Saved in Gmail Drafts (${gmailDraftId}) and Inbox -> Needs Review before sending.`;
  } else {
    replyText = `${generated.reply} Saved locally in Inbox -> Needs Review (${syncNote}).`;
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

  return NextResponse.json({
    reply: replyText,
    source: `${generated.source} · ${syncState === "gws-synced" ? "gws CLI" : "Local Draft"}`,
    savedDraft: record,
    gwsStatus,
  });
}
