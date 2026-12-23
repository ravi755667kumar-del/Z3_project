"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { GwsStatusInfo, TypingDots } from "../../_components/chatbot-shared";

interface ChatMessage {
  id: string;
  role: "agent" | "user";
  text: string;
  source?: string;
  draftId?: string;
  draftStatus?: "Needs Review" | "Auto-Replied";
  actionLink?: { label: string; href: string };
}

const initialMessages: ChatMessage[] = [
  {
    id: "m1",
    role: "agent",
    text: "Morning Alex! Ask me to draft or send an email (saved first), schedule a Google Calendar + Meet event, create an instant Meet room, or write a Google Doc via gws CLI.",
    source: "gws CLI · Gmail · Calendar · Meet · Docs",
  },
];

const quickPrompts = [
  "Draft an email to maya@northstar.example about Q4 renewal seats",
  "Schedule a meeting tomorrow with Google Meet",
  "Create an instant Google Meet link",
  "Create a Google Doc titled Weekly Sync Notes",
];

export default function AgentPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [tools, setTools] = useState({
    Gmail: true,
    Calendar: true,
    Meet: true,
    Docs: true,
    Drive: true,
    Sheets: true,
    Analytics: true,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/integrations")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { gwsStatus?: GwsStatusInfo } | null) => {
        if (active && data?.gwsStatus) {
          setGwsStatus(data.gwsStatus);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, submitting]);

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    setMessages((prev) => [
      ...prev,
      {
        id: `m-${prev.length + 1}-u`,
        role: "user",
        text: trimmed,
      },
    ]);
    setInput("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, tools }),
      });

      const data = (await res.json()) as {
        reply?: string;
        source?: string;
        error?: string;
        gwsStatus?: GwsStatusInfo;
        savedDraft?: { id?: string; status?: "Needs Review" | "Auto-Replied" } | null;
        actionLink?: { label: string; href: string };
      };

      if (data.gwsStatus) {
        setGwsStatus(data.gwsStatus);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${prev.length + 1}-a`,
          role: "agent",
          text: data.reply || data.error || "Could not process prompt.",
          source: data.source || "gws CLI",
          draftId: data.savedDraft?.id,
          draftStatus: data.savedDraft?.status,
          actionLink: data.actionLink,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${prev.length + 1}-err`,
          role: "agent",
          text: "Network error while contacting the workspace agent endpoint.",
          source: "Error",
        },
      ]);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendPrompt(input);
  }

  const gwsConnected = Boolean(gwsStatus?.installed && gwsStatus?.authenticated);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="ws-card flex h-[calc(100vh-140px)] min-h-[480px] flex-col justify-between lg:col-span-8">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceeed] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#267d61] text-sm font-bold text-white">
                ✳
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#0a0a0a]">Flowstate Co-Pilot</h2>
                <p className="text-xs text-[#565b59]">
                  {gwsConnected
                    ? "Connected to your workspace via gws CLI"
                    : gwsStatus
                      ? gwsStatus.message
                      : "Connected to your workspace via gws CLI"}
                </p>
              </div>
            </div>
            <span className={gwsConnected ? "ws-pill" : "ws-pill ws-pill-dark"}>
              {gwsConnected ? "gws CLI Ready" : "Draft Mode (Local + gws)"}
            </span>
          </div>

          <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#0a0a0a] text-white"
                      : "border border-[#dce8e3] bg-[#f4f8f6] text-[#0a0a0a]"
                  }`}
                >
                  <p>{msg.text}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    {msg.source && (
                      <span className="inline-block text-[11px] font-semibold text-[#267d61]">
                        Source: {msg.source}
                      </span>
                    )}
                    {msg.draftId && (
                      <Link
                        href="/workspace/inbox"
                        className="text-[11px] font-bold text-[#0a0a0a] underline decoration-[#267d61] underline-offset-2 hover:text-[#267d61]"
                      >
                        {msg.draftStatus === "Auto-Replied"
                          ? "View Sent in Inbox →"
                          : "Open in Inbox →"}
                      </Link>
                    )}
                    {msg.actionLink && (
                      <a
                        href={msg.actionLink.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-[#0a0a0a] underline decoration-[#267d61] underline-offset-2 hover:text-[#267d61]"
                      >
                        {msg.actionLink.label}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {submitting && (
              <div className="flex justify-start">
                <div className="rounded-2xl border border-[#dce8e3] bg-[#f4f8f6] px-4 py-3.5">
                  <TypingDots />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="mt-6 space-y-3 border-t border-[#eceeed] pt-4">
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={submitting}
                onClick={() => void sendPrompt(prompt)}
                className="rounded-full border border-[#d5dbd8] bg-white px-3 py-1.5 text-xs font-medium text-[#0a0a0a] transition hover:border-[#267d61] hover:bg-[#eaf4f0] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={submitting}
              placeholder="Ask your agent to draft an email (saved before sending), schedule, or analyze..."
              className="flex-1 rounded-xl border border-[#d5dbd8] bg-white px-3.5 py-2.5 text-sm text-[#0a0a0a] outline-none focus:border-[#267d61] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={submitting}
              className="ws-btn-teal shrink-0 disabled:opacity-60"
            >
              {submitting ? "Sending..." : "Send ↑"}
            </button>
          </form>
        </div>
      </section>

      <aside className="space-y-6 lg:col-span-4">
        <div className="ws-card">
          <span className="ws-kicker">TOOL ACCESS</span>
          <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">Allowed Workspace Context</h3>
          <p className="mt-1 text-xs text-[#565b59]">
            Choose which connected tools the agent can read and draft with via gws CLI.
          </p>

          <div className="mt-4 space-y-2.5">
            {Object.entries(tools).map(([name, enabled]) => (
              <button
                key={name}
                type="button"
                onClick={() =>
                  setTools((prev) => ({
                    ...prev,
                    [name]: !prev[name as keyof typeof prev],
                  }))
                }
                className="flex w-full items-center justify-between rounded-xl border border-[#e4e7e6] px-3 py-2.5 text-left transition hover:border-[#267d61]"
              >
                <span className="text-sm font-medium text-[#0a0a0a]">{name}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    enabled
                      ? "bg-[#267d61] text-white"
                      : "bg-[#f2f5f4] text-[#565b59]"
                  }`}
                >
                  {enabled ? "Enabled" : "Paused"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
