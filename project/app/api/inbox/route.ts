import { NextResponse } from "next/server";
import { connection } from "next/server";
import {
  createGmailDraft,
  getGwsAuthStatus,
  GwsError,
  listGmailDrafts,
  sendGmailDraft,
} from "@/lib/gws";
import {
  EmailThreadRecord,
  readFlowstateData,
  recordActivityHistory,
  updateFlowstateData,
} from "@/lib/store";

function mergeDrafts(
  localThreads: EmailThreadRecord[],
  remoteDrafts: Awaited<ReturnType<typeof listGmailDrafts>>["drafts"]
): EmailThreadRecord[] {
  const knownDraftIds = new Set(
    localThreads.map((t) => t.gmailDraftId).filter((id): id is string => Boolean(id))
  );

  const remoteOnly: EmailThreadRecord[] = remoteDrafts
    .filter((remote) => !knownDraftIds.has(remote.draftId))
    .map((remote) => ({
      id: `gws-${remote.draftId}`,
      to: remote.to,
      sender: remote.to ? `To: ${remote.to}` : remote.sender,
      subject: remote.subject,
      snippet: remote.snippet,
      time: remote.time,
      status: "Needs Review",
      draft: remote.body,
      gmailDraftId: remote.draftId,
      gmailMessageId: remote.messageId,
      syncState: "gws-synced",
      createdAt: new Date().toISOString(),
    }));

  return [...remoteOnly, ...localThreads];
}

export async function GET() {
  await connection();
  const [store, remote] = await Promise.all([
    readFlowstateData(),
    listGmailDrafts(8),
  ]);

  const threads = mergeDrafts(store.threads, remote.drafts);

  return NextResponse.json({
    threads,
    gwsStatus: remote.status,
  });
}

interface DraftPayloadBody {
  id?: string;
  to?: string;
  subject?: string;
  draft?: string;
}

function buildRemoteUpsertRecord(
  id: string,
  body: DraftPayloadBody
): EmailThreadRecord {
  const recipient = (body.to ?? "").trim();
  const subject = (body.subject ?? "").trim() || "Draft from Gmail";
  const content = body.draft ?? "";
  return {
    id,
    to: recipient,
    sender: recipient ? `To: ${recipient}` : "Gmail Draft",
    subject,
    snippet: content.slice(0, 120),
    time: "Gmail Draft",
    status: "Needs Review",
    draft: content,
    gmailDraftId: id.startsWith("gws-") ? id.slice(4) : undefined,
    syncState: "local-only",
    createdAt: new Date().toISOString(),
  };
}

export async function PATCH(request: Request) {
  let body: DraftPayloadBody;
  try {
    body = (await request.json()) as DraftPayloadBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: "Thread id is required" }, { status: 400 });
  }

  let updatedRecord: EmailThreadRecord | undefined;

  await updateFlowstateData((current) => {
    const exists = current.threads.some((item) => item.id === body.id);
    const sourceThreads =
      !exists && body.id!.startsWith("gws-")
        ? [buildRemoteUpsertRecord(body.id!, body), ...current.threads]
        : current.threads;

    const nextThreads = sourceThreads.map((item) => {
      if (item.id !== body.id) return item;
      const nextTo = body.to !== undefined ? body.to.trim() : item.to;
      const nextSubject =
        body.subject !== undefined ? body.subject.trim() : item.subject;
      const nextDraft = body.draft !== undefined ? body.draft : item.draft;
      updatedRecord = {
        ...item,
        to: nextTo,
        sender: nextTo ? `To: ${nextTo}` : item.sender,
        subject: nextSubject || item.subject,
        draft: nextDraft,
        // Clear stale gmailDraftId after local edit so send creates a fresh exact draft first.
        gmailDraftId: undefined,
        syncState: "local-only",
      };
      return updatedRecord;
    });

    return { ...current, threads: nextThreads };
  });

  if (!updatedRecord) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  await recordActivityHistory({
    service: "gmail",
    action: "Draft Updated",
    title: updatedRecord.subject,
    detail: updatedRecord.to ? `To: ${updatedRecord.to}` : "Recipient pending review",
    status: "draft",
    linkUrl: "/workspace/inbox",
    metadata: { threadId: updatedRecord.id },
  });

  return NextResponse.json({ thread: updatedRecord });
}

export async function POST(request: Request) {
  let body: DraftPayloadBody;
  try {
    body = (await request.json()) as DraftPayloadBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: "Thread id is required" }, { status: 400 });
  }

  const store = await readFlowstateData();
  const existing = store.threads.find((t) => t.id === body.id);
  const target =
    existing ??
    (body.id.startsWith("gws-") ? buildRemoteUpsertRecord(body.id, body) : undefined);

  if (!target) {
    return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  }

  const recipient = (body.to ?? target.to).trim();
  const subject = (body.subject ?? target.subject).trim() || "Follow-up from Flowstate";
  const content = body.draft ?? target.draft;

  if (!recipient || !recipient.includes("@")) {
    return NextResponse.json(
      { error: "Please enter a valid recipient email address before sending." },
      { status: 400 }
    );
  }

  const gwsStatus = await getGwsAuthStatus();
  if (!gwsStatus.installed || !gwsStatus.authenticated) {
    return NextResponse.json(
      {
        error: gwsStatus.message,
        code: gwsStatus.installed ? "NOT_AUTHENTICATED" : "CLI_NOT_INSTALLED",
        gwsStatus,
      },
      { status: 422 }
    );
  }

  try {
    const isModified =
      !existing ||
      recipient !== target.to ||
      subject !== target.subject ||
      content !== target.draft;
    let draftId = isModified ? undefined : target.gmailDraftId;

    // Guarantee the latest draft exists in Gmail before sending.
    if (!draftId) {
      const created = await createGmailDraft({
        to: recipient,
        subject,
        body: content,
      });
      draftId = created.draftId;
    }

    const sent = await sendGmailDraft(draftId);
    let savedThread: EmailThreadRecord | undefined;

    await updateFlowstateData((current) => {
      const baseList = current.threads.some((item) => item.id === body.id)
        ? current.threads
        : [target, ...current.threads];

      return {
        ...current,
        threads: baseList.map((item) => {
          if (item.id !== body.id) return item;
          savedThread = {
            ...item,
            to: recipient,
            sender: `To: ${recipient}`,
            subject,
            draft: content,
            gmailDraftId: draftId,
            gmailMessageId: sent.messageId,
            syncState: "gws-synced",
            status: "Auto-Replied",
            sentAt: new Date().toISOString(),
          };
          return savedThread;
        }),
      };
    });

    await recordActivityHistory({
      service: "gmail",
      action: "Email Sent",
      title: subject,
      detail: `To: ${recipient}`,
      status: "sent",
      linkUrl: sent.messageId
        ? `https://mail.google.com/mail/u/0/#all/${sent.messageId}`
        : "/workspace/inbox",
      metadata: {
        threadId: body.id,
        gmailDraftId: draftId,
        gmailMessageId: sent.messageId,
      },
    });

    return NextResponse.json({
      thread: savedThread,
      gwsStatus,
    });
  } catch (err) {
    const gwsErr =
      err instanceof GwsError
        ? err
        : new GwsError("COMMAND_FAILED", "Failed to send email via gws CLI");
    return NextResponse.json(
      {
        error: gwsErr.message,
        code: gwsErr.code,
        gwsStatus,
      },
      { status: 422 }
    );
  }
}
