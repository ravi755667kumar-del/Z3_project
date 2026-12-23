"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

interface DocItem {
  id: string;
  name: string;
  folder: string;
  updated: string;
  summary: string;
  webViewLink?: string;
  syncState?: "gws-synced" | "local-only";
}

interface GwsStatusInfo {
  installed: boolean;
  authenticated: boolean;
  services?: {
    gmail: boolean;
    calendar: boolean;
    docs: boolean;
    drive: boolean;
    meet: boolean;
  };
  message: string;
}

export default function DocsPage() {
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [query, setQuery] = useState("");
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const [scopeError, setScopeError] = useState<string | null>(null);
  const [loginCommand, setLoginCommand] = useState("");
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [creating, setCreating] = useState(false);
  const [createFeedback, setCreateFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  const [appendDocId, setAppendDocId] = useState("");
  const [appendText, setAppendText] = useState("");
  const [appending, setAppending] = useState(false);
  const [appendFeedback, setAppendFeedback] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/docs")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            docs?: DocItem[];
            gwsStatus?: GwsStatusInfo;
            scopeError?: string | null;
            loginCommand?: string;
          } | null
        ) => {
          if (!active || !data) return;
          if (data.docs) {
            setDocs(data.docs);
            const firstSynced = data.docs.find((d) => d.syncState === "gws-synced");
            if (firstSynced) {
              setAppendDocId((prev) => prev || firstSynced.id);
            }
          }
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

  async function handleCreateDoc(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    setCreateFeedback(null);

    try {
      const res = await fetch("/api/docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          title: title.trim(),
          content: content.trim(),
        }),
      });
      const data = (await res.json()) as {
        doc?: DocItem;
        error?: string;
        loginCommand?: string;
      };
      if (data.loginCommand) setLoginCommand(data.loginCommand);
      if (!res.ok || !data.doc) {
        setCreateFeedback({
          kind: "error",
          text: data.error || "Could not create Google Doc via gws CLI.",
        });
        return;
      }
      setDocs((prev) => [data.doc!, ...prev]);
      setAppendDocId(data.doc.id);
      setTitle("");
      setContent("");
      setCreateFeedback({
        kind: "ok",
        text: `Created Google Doc "${data.doc.name}" via gws CLI.`,
      });
    } catch {
      setCreateFeedback({ kind: "error", text: "Network error while creating Google Doc." });
    } finally {
      setCreating(false);
    }
  }

  async function handleAppendDoc(e: FormEvent) {
    e.preventDefault();
    if (!appendDocId.trim() || !appendText.trim() || appending) return;
    setAppending(true);
    setAppendFeedback(null);

    try {
      const res = await fetch("/api/docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "append",
          documentId: appendDocId.trim(),
          text: appendText.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        loginCommand?: string;
      };
      if (data.loginCommand) setLoginCommand(data.loginCommand);
      if (!res.ok || !data.ok) {
        setAppendFeedback({
          kind: "error",
          text: data.error || "Could not append notes to Google Doc via gws CLI.",
        });
        return;
      }
      setAppendText("");
      setAppendFeedback({
        kind: "ok",
        text: "Appended notes to Google Doc via gws CLI.",
      });
    } catch {
      setAppendFeedback({ kind: "error", text: "Network error while updating Google Doc." });
    } finally {
      setAppending(false);
    }
  }

  const filtered = docs.filter(
    (doc) =>
      doc.name.toLowerCase().includes(query.toLowerCase()) ||
      doc.summary.toLowerCase().includes(query.toLowerCase())
  );

  const docsConnected = Boolean(
    gwsStatus?.installed && gwsStatus?.authenticated && gwsStatus?.services?.docs
  );

  return (
    <div className="space-y-5">
      {scopeError && (
        <div className="ws-card border-[#dce8e3] bg-[#f4f8f6] text-xs text-[#0a0a0a]">
          <strong className="font-semibold text-[#267d61]">Google Docs Scope Needed:</strong>{" "}
          {scopeError}
          {loginCommand && (
            <code className="mt-2 block overflow-x-auto rounded-lg border border-[#d5dbd8] bg-white px-3 py-2 text-[11px]">
              {loginCommand}
            </code>
          )}
        </div>
      )}

      <div className="ws-card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Google Docs..."
          className="w-full rounded-xl border border-[#d5dbd8] bg-white px-3.5 py-2 text-sm text-[#0a0a0a] outline-none focus:border-[#267d61] sm:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className={docsConnected ? "ws-pill" : "ws-pill ws-pill-dark"}>
            {docsConnected ? "Docs Connected (gws)" : "Scope Setup Needed"}
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setReloadTick((n) => n + 1);
            }}
            className="ws-btn-outline !min-h-[34px] !px-3 !text-xs"
          >
            Refresh
          </button>
          <Link href="/workspace/drive" className="ws-btn-outline !min-h-[34px] !px-3 !text-xs">
            Open Drive ↗
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
          {loading && docs.length === 0 ? (
            <div className="ws-card text-xs text-[#565b59]">Loading Google Docs...</div>
          ) : filtered.length === 0 ? (
            <div className="ws-card text-xs text-[#565b59]">
              No matching Google Docs found. Create a new doc using the form on the right.
            </div>
          ) : (
            filtered.map((doc) => (
              <article key={doc.id} className="ws-card flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="ws-pill">{doc.folder}</span>
                    <span className="text-xs text-[#6e7471]">{doc.updated}</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-[#0a0a0a]">{doc.name}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#565b59]">{doc.summary}</p>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#eff1f0] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      setAppendDocId(doc.id);
                      setAppendFeedback(null);
                    }}
                    className="text-xs font-semibold text-[#267d61] hover:underline"
                  >
                    Append Notes
                  </button>
                  {doc.webViewLink ? (
                    <a
                      href={doc.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#0a0a0a] hover:text-[#267d61] hover:underline"
                    >
                      Open Google Doc ↗
                    </a>
                  ) : (
                    <span className="text-xs font-medium text-[#6e7471]">
                      {doc.syncState === "gws-synced" ? "Synced via gws CLI" : "Local Preview"}
                    </span>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <article className="ws-card">
            <span className="ws-kicker">✳ GWS CLI · CREATE DOC</span>
            <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">Create New Google Doc</h3>
            <form onSubmit={handleCreateDoc} className="mt-3 space-y-2.5">
              <label className="block text-xs font-semibold text-[#565b59]">
                Document Title
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Weekly Sync — Action Items"
                  className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-1.5 text-xs font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#565b59]">
                Initial Content (optional)
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Agenda, notes, and follow-up tasks..."
                  className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-2 text-xs font-normal leading-relaxed text-[#0a0a0a] outline-none focus:border-[#267d61]"
                />
              </label>
              <button
                type="submit"
                disabled={creating}
                className="ws-btn-teal w-full disabled:opacity-60"
              >
                {creating ? "Creating Doc..." : "Create Google Doc"}
              </button>
            </form>

            {createFeedback && (
              <div
                className={`mt-3 rounded-xl border px-3 py-2 text-xs font-medium ${
                  createFeedback.kind === "ok"
                    ? "border-[#cde2da] bg-[#eaf4f0] text-[#267d61]"
                    : "border-[#e5c7c7] bg-[#fdf4f4] text-[#8f2626]"
                }`}
              >
                {createFeedback.text}
              </div>
            )}
          </article>

          <article className="ws-card">
            <span className="ws-kicker">APPEND NOTES</span>
            <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">Update Existing Doc</h3>
            <form onSubmit={handleAppendDoc} className="mt-3 space-y-2.5">
              <label className="block text-xs font-semibold text-[#565b59]">
                Document ID
                <input
                  type="text"
                  required
                  value={appendDocId}
                  onChange={(e) => setAppendDocId(e.target.value)}
                  placeholder="Click Append Notes on a doc or paste ID"
                  className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-1.5 text-xs font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
                />
              </label>
              <label className="block text-xs font-semibold text-[#565b59]">
                Text to Append
                <textarea
                  rows={3}
                  required
                  value={appendText}
                  onChange={(e) => setAppendText(e.target.value)}
                  placeholder="Add meeting decisions or next steps..."
                  className="mt-1 w-full rounded-lg border border-[#d5dbd8] bg-white px-3 py-2 text-xs font-normal leading-relaxed text-[#0a0a0a] outline-none focus:border-[#267d61]"
                />
              </label>
              <button
                type="submit"
                disabled={appending}
                className="ws-btn-outline w-full disabled:opacity-60"
              >
                {appending ? "Appending..." : "Append to Google Doc"}
              </button>
            </form>

            {appendFeedback && (
              <div
                className={`mt-3 rounded-xl border px-3 py-2 text-xs font-medium ${
                  appendFeedback.kind === "ok"
                    ? "border-[#cde2da] bg-[#eaf4f0] text-[#267d61]"
                    : "border-[#e5c7c7] bg-[#fdf4f4] text-[#8f2626]"
                }`}
              >
                {appendFeedback.text}
              </div>
            )}
          </article>
        </aside>
      </div>
    </div>
  );
}
