"use client";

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

export default function DrivePage() {
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [query, setQuery] = useState("");
  const [folder, setFolder] = useState("All");
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const [scopeError, setScopeError] = useState<string | null>(null);
  const [loginCommand, setLoginCommand] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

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
          if (data.docs) setDocs(data.docs);
          if (data.gwsStatus) setGwsStatus(data.gwsStatus);
          if (data.scopeError) setScopeError(data.scopeError);
          if (data.loginCommand) setLoginCommand(data.loginCommand);
        }
      )
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleCreateDoc(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    setFeedback(null);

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
        setFeedback({
          kind: "error",
          text: data.error || "Could not create Google Doc via gws CLI.",
        });
        return;
      }
      setDocs((prev) => [data.doc!, ...prev]);
      setTitle("");
      setContent("");
      setFeedback({
        kind: "ok",
        text: `Created Google Doc "${data.doc.name}" via gws CLI.`,
      });
    } catch {
      setFeedback({ kind: "error", text: "Network error while creating Google Doc." });
    } finally {
      setCreating(false);
    }
  }

  const filtered = docs.filter((file) => {
    const matchesFolder = folder === "All" || file.folder === folder;
    const matchesQuery =
      file.name.toLowerCase().includes(query.toLowerCase()) ||
      file.summary.toLowerCase().includes(query.toLowerCase());
    return matchesFolder && matchesQuery;
  });

  const docsConnected = Boolean(
    gwsStatus?.installed && gwsStatus?.authenticated && gwsStatus?.services?.docs
  );

  return (
    <div className="space-y-5">
      {scopeError && (
        <div className="ws-card border-[#dce8e3] bg-[#f4f8f6] text-xs text-[#0a0a0a]">
          <strong className="font-semibold text-[#267d61]">Google Docs / Drive Scope Needed:</strong>{" "}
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
          placeholder="Search Google Docs & Drive files..."
          className="w-full rounded-xl border border-[#d5dbd8] bg-white px-3.5 py-2 text-sm text-[#0a0a0a] outline-none focus:border-[#267d61] sm:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className={docsConnected ? "ws-pill" : "ws-pill ws-pill-dark"}>
            {docsConnected ? "Docs Connected (gws)" : "Scope Setup Needed"}
          </span>
          {["All", "Google Docs", "Proposals", "Meeting Notes", "Reports"].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFolder(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                folder === cat
                  ? "bg-[#267d61] text-white"
                  : "bg-[#f2f5f4] text-[#0a0a0a] hover:bg-[#e3eee9]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
          {loading && docs.length === 0 ? (
            <div className="ws-card text-xs text-[#565b59]">Loading Google Docs...</div>
          ) : (
            filtered.map((file) => (
              <article key={file.id} className="ws-card flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="ws-pill">{file.folder}</span>
                    <span className="text-xs text-[#6e7471]">{file.updated}</span>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-[#0a0a0a]">{file.name}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#565b59]">{file.summary}</p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#eff1f0] pt-3">
                  <span className="text-xs font-medium text-[#267d61]">
                    {file.syncState === "gws-synced" ? "Synced via gws CLI" : "Local Preview"}
                  </span>
                  {file.webViewLink ? (
                    <a
                      href={file.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#0a0a0a] hover:text-[#267d61] hover:underline"
                    >
                      Open Google Doc ↗
                    </a>
                  ) : (
                    <span className="text-xs font-semibold text-[#0a0a0a]">Google Docs</span>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        <aside className="lg:col-span-4">
          <article className="ws-card">
            <span className="ws-kicker">✳ GWS CLI · GOOGLE DOCS</span>
            <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">Create New Google Doc</h3>
            <p className="mt-1 text-xs text-[#565b59]">
              Creates a real Google Doc and writes initial notes using `gws docs`.
            </p>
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

            {feedback && (
              <div
                className={`mt-3 rounded-xl border px-3 py-2 text-xs font-medium ${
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
