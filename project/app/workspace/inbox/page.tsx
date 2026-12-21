"use client";

import { useEffect, useState } from "react";

interface Thread {
  id: string;
  to: string;
  sender: string;
  subject: string;
  snippet: string;
  time: string;
  status: "Needs Review" | "Auto-Replied";
  draft: string;
  gmailDraftId?: string;
  syncState?: "gws-synced" | "local-only";
}

interface GwsStatusInfo {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  message: string;
}

interface DraftFields {
  to: string;
  subject: string;
  draft: string;
}

export default function InboxPage() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [filter, setFilter] = useState<"All" | "Needs Review" | "Auto-Replied">("All");
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [editsById, setEditsById] = useState<Record<string, DraftFields>>({});

  useEffect(() => {
    let active = true;
    fetch("/api/inbox")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { threads?: Thread[]; gwsStatus?: GwsStatusInfo } | null) => {
        if (!active || !data) return;
        if (data.threads) {
          setThreads(data.threads);
          setSelectedId((prev) =>
            prev && data.threads!.some((t) => t.id === prev)
              ? prev
              : (data.threads![0]?.id ?? "")
          );
        }
        if (data.gwsStatus) {
          setGwsStatus(data.gwsStatus);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const visibleThreads = threads.filter((t) =>
    filter === "All" ? true : t.status === filter
  );
  const activeThread =
    threads.find((t) => t.id === selectedId) ?? visibleThreads[0] ?? threads[0];

  const activeDraft: DraftFields = activeThread
    ? (editsById[activeThread.id] ?? {
        to: activeThread.to ?? "",
        subject: activeThread.subject ?? "",
        draft: activeThread.draft ?? "",
      })
    : { to: "", subject: "", draft: "" };

  function updateActiveField(field: keyof DraftFields, value: string) {
    if (!activeThread) return;
    setEditsById((prev) => {
      const base = prev[activeThread.id] ?? {
        to: activeThread.to ?? "",
        subject: activeThread.subject ?? "",
        draft: activeThread.draft ?? "",
      };
      return {
        ...prev,
        [activeThread.id]: { ...base, [field]: value },
      };
    });
  }

  function selectThread(id: string) {
    setSelectedId(id);
    setFeedback(null);
  }

  async function saveDraftChanges() {
    if (!activeThread || saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/inbox", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: activeThread.id,
          to: activeDraft.to,
          subject: activeDraft.subject,
          draft: activeDraft.draft,
        }),
      });
      const data = (await res.json()) as { thread?: Thread; error?: string };
      if (!res.ok || !data.thread) {
        setFeedback({ kind: "error", text: data.error || "Could not save draft changes." });
        return;
      }
      setThreads((prev) =>
        prev.map((item) => (item.id === data.thread!.id ? data.thread! : item))
      );
      setEditsById((prev) => {
        const next = { ...prev };
        delete next[data.thread!.id];
        return next;
      });
      setFeedback({ kind: "ok", text: "Draft updated and saved before sending." });
    } catch {
      setFeedback({ kind: "error", text: "Network error while saving draft." });
    } finally {
      setSaving(false);
    }
  }

  async function approveSend(id: string) {
    if (sending) return;
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/inbox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          to: activeDraft.to,
          subject: activeDraft.subject,
          draft: activeDraft.draft,
        }),
      });
      const data = (await res.json()) as {
        thread?: Thread;
        error?: string;
        gwsStatus?: GwsStatusInfo;
      };
      if (data.gwsStatus) {
        setGwsStatus(data.gwsStatus);
      }
      if (!res.ok || !data.thread) {
        setFeedback({
          kind: "error",
          text: data.error || "Could not send email via gws CLI.",
        });
        return;
      }
      setThreads((prev) =>
        prev.map((item) => (item.id === data.thread!.id ? data.thread! : item))
      );
      setEditsById((prev) => {
        const next = { ...prev };
        delete next[data.thread!.id];
        return next;
      });
      setFeedback({ kind: "ok", text: "Email sent via gws CLI." });
    } catch {
      setFeedback({ kind: "error", text: "Network error while sending email." });
    } finally {
      setSending(false);
    }
  }

  const gwsReady = Boolean(gwsStatus?.installed && gwsStatus?.authenticated);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(["All", "Needs Review", "Auto-Replied"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                filter === tab
                  ? "bg-[#267d61] text-white"
                  : "border border-[#e4e7e6] bg-white text-[#0a0a0a] hover:border-[#267d61]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={gwsReady ? "ws-pill" : "ws-pill ws-pill-dark"}>
            {gwsReady ? "gws CLI Connected" : "gws Login Required to Send"}
          </span>
          <span className="ws-pill">
            {threads.filter((t) => t.status === "Needs Review").length} awaiting approval
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="ws-card divide-y divide-[#eff1f0] !p-2 lg:col-span-5">
          {loading && threads.length === 0 ? (
            <div className="p-4 text-xs text-[#565b59]">Loading Gmail drafts...</div>
          ) : (
            visibleThreads.map((thread) => {
              const isSelected = thread.id === activeThread?.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => selectThread(thread.id)}
                  className={`w-full rounded-xl p-3.5 text-left transition ${
                    isSelected ? "bg-[#eaf4f0]" : "hover:bg-[#f6f8f7]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-bold text-[#0a0a0a]">{thread.sender}</strong>
                    <span className="text-[11px] text-[#6e7471]">{thread.time}</span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#0a0a0a]">{thread.subject}</div>
                  <p className="mt-1 truncate text-xs text-[#565b59]">{thread.snippet}</p>
                  <span
                    className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      thread.status === "Needs Review"
                        ? "bg-[#0a0a0a] text-white"
                        : "bg-white text-[#267d61] border border-[#cde2da]"
                    }`}
                  >
                    {thread.status}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {activeThread ? (
          <article className="ws-card flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#eceeed] pb-4">
                <div>
                  <span className="ws-kicker">GMAIL · GWS CLI</span>
                  <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">{activeThread.subject}</h2>
                  <p className="text-xs text-[#565b59]">
                    {activeThread.sender} · {activeThread.time}
                    {activeThread.gmailDraftId ? ` · Draft #${activeThread.gmailDraftId}` : ""}
                  </p>
                </div>
                <span
                  className={
                    activeThread.status === "Needs Review" ? "ws-pill ws-pill-dark" : "ws-pill"
                  }
                >
                  {activeThread.status}
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-[#e4e7e6] bg-[#f9fbfa] p-4 text-sm text-[#0a0a0a]">
                {activeThread.snippet}
              </div>

              <div className="mt-5 space-y-3">
                <span className="ws-kicker">✳ AI-DRAFTED REPLY (SAVED BEFORE SEND)</span>

                {activeThread.status === "Needs Review" ? (
                  <div className="space-y-2.5 rounded-xl border border-[#cde2da] bg-[#f4f8f6] p-4">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <label className="block text-xs font-semibold text-[#565b59]">
                        To
                        <input
                          type="email"
                          value={activeDraft.to}
                          onChange={(e) => updateActiveField("to", e.target.value)}
                          placeholder="recipient@example.com"
                          className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-1.5 text-sm font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-[#565b59]">
                        Subject
                        <input
                          type="text"
                          value={activeDraft.subject}
                          onChange={(e) => updateActiveField("subject", e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-1.5 text-sm font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
                        />
                      </label>
                    </div>
                    <label className="block text-xs font-semibold text-[#565b59]">
                      Message Body
                      <textarea
                        rows={5}
                        value={activeDraft.draft}
                        onChange={(e) => updateActiveField("draft", e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-2 text-sm font-normal leading-relaxed text-[#0a0a0a] outline-none focus:border-[#267d61]"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#cde2da] bg-[#f4f8f6] p-4 text-sm leading-relaxed text-[#0a0a0a]">
                    {activeThread.draft}
                  </div>
                )}
              </div>

              {feedback && (
                <div
                  className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    feedback.kind === "ok"
                      ? "border-[#cde2da] bg-[#eaf4f0] text-[#267d61]"
                      : "border-[#e5c7c7] bg-[#fdf4f4] text-[#8f2626]"
                  }`}
                >
                  {feedback.text}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-[#eceeed] pt-4">
              {activeThread.status === "Needs Review" ? (
                <>
                  <button
                    type="button"
                    disabled={sending || saving}
                    onClick={() => void approveSend(activeThread.id)}
                    className="ws-btn-teal disabled:opacity-60"
                  >
                    {sending ? "Sending via gws..." : "Approve & Send Reply ✓"}
                  </button>
                  <button
                    type="button"
                    disabled={saving || sending}
                    onClick={() => void saveDraftChanges()}
                    className="ws-btn-outline disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Draft"}
                  </button>
                </>
              ) : (
                <span className="ws-pill">✓ Sent via gws CLI</span>
              )}
            </div>
          </article>
        ) : (
          <article className="ws-card lg:col-span-7">
            <p className="text-sm text-[#565b59]">No email drafts found yet.</p>
          </article>
        )}
      </div>
    </div>
  );
}
