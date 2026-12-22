import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { GWS_FULL_LOGIN_COMMAND, listGmailHistory } from "@/lib/gws";
import { readFlowstateData } from "@/lib/store";

export interface GmailHistoryEntry {
  id: string;
  threadId?: string;
  from: string;
  to: string;
  subject: string;
  snippet: string;
  body: string;
  date: string;
  direction: "Sent" | "Received";
  syncState: "gws-synced" | "local-only";
  gmailUrl?: string;
}

export async function GET(request: NextRequest) {
  await connection();
  const filterParam = request.nextUrl.searchParams.get("filter");
  const filter: "all" | "sent" | "received" =
    filterParam === "sent" || filterParam === "received" ? filterParam : "all";
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const maxParam = Number(request.nextUrl.searchParams.get("maxResults"));
  const maxResults = Number.isFinite(maxParam) && maxParam > 0 ? Math.min(maxParam, 25) : 12;

  const [historyRes, store] = await Promise.all([
    listGmailHistory({ maxResults, filter, q }),
    readFlowstateData(),
  ]);

  const remoteItems: GmailHistoryEntry[] = historyRes.items.map((item) => ({
    id: item.id,
    threadId: item.threadId,
    from: item.from,
    to: item.to,
    subject: item.subject,
    snippet: item.snippet,
    body: item.body,
    date: item.date,
    direction: item.direction,
    syncState: "gws-synced",
    gmailUrl: `https://mail.google.com/mail/u/0/#all/${item.threadId || item.id}`,
  }));

  const seenIds = new Set(remoteItems.map((i) => i.id));
  const queryLower = q.toLowerCase();

  const localSentFallback: GmailHistoryEntry[] =
    filter === "received"
      ? []
      : store.threads
          .filter((t) => t.status === "Auto-Replied")
          .filter((t) => !t.gmailMessageId || !seenIds.has(t.gmailMessageId))
          .filter((t) => {
            if (!queryLower) return true;
            return (
              t.subject.toLowerCase().includes(queryLower) ||
              t.to.toLowerCase().includes(queryLower) ||
              t.draft.toLowerCase().includes(queryLower)
            );
          })
          .map((t) => ({
            id: t.gmailMessageId || t.id,
            from: historyRes.status.account || "Me",
            to: t.to,
            subject: t.subject,
            snippet: t.draft.slice(0, 140),
            body: t.draft,
            date: t.sentAt
              ? new Date(t.sentAt).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })
              : t.time,
            direction: "Sent",
            syncState: t.syncState,
          }));

  return NextResponse.json({
    items: [...remoteItems, ...localSentFallback],
    gwsStatus: historyRes.status,
    scopeError: historyRes.error || null,
    loginCommand: GWS_FULL_LOGIN_COMMAND,
  });
}
