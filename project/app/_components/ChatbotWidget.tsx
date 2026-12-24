"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ChatbotIcon, GwsStatusInfo, TypingDots } from "./chatbot-shared";

interface WidgetMessage {
  id: string;
  role: "agent" | "user";
  text: string;
  source?: string;
  draftId?: string;
  draftStatus?: "Needs Review" | "Auto-Replied";
  actionLink?: { label: string; href: string };
}

const initialWidgetMessages: WidgetMessage[] = [
  {
    id: "w-1",
    role: "agent",
    text: "Hi! Ask me to draft an email (saved to Inbox before sending), schedule a Google Calendar + Meet event, create a Meet link, or write a Google Doc via gws CLI.",
    source: "Flowstate AI · gws CLI",
  },
];

const defaultTools = {
  Gmail: true,
  Calendar: true,
  Meet: true,
  Docs: true,
  Drive: true,
  Analytics: true,
};

export function ChatbotWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const [messages, setMessages] = useState<WidgetMessage[]>(initialWidgetMessages);
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
    const onOpenChatbot = () => setOpen(true);
    window.addEventListener("flowstate:open-chatbot", onOpenChatbot);
    return () => window.removeEventListener("flowstate:open-chatbot", onOpenChatbot);
  }, []);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, submitting, open]);

  // Show only inside /workspace; /workspace/agent already has the full chatbot view.
  if (!pathname?.startsWith("/workspace") || pathname === "/workspace/agent") {
    return null;
  }

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    setOpen(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `w-${prev.length + 1}-u`,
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
        body: JSON.stringify({ prompt: trimmed, tools: defaultTools }),
      });

      const data = (await res.json()) as {
        reply?: string;
        source?: string;
        error?: string;
        gwsStatus?: GwsStatusInfo;
        savedDraft?: { id?: string; status?: "Needs Review" | "Auto-Replied" } | null;
        bookedEvent?: { id?: string } | null;
        actionLink?: { label: string; href: string };
      };

      if (data.gwsStatus) {
        setGwsStatus(data.gwsStatus);
      }

      if (data.bookedEvent?.id) {
        window.dispatchEvent(new CustomEvent("flowstate:calendar-updated"));
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `w-${prev.length + 1}-a`,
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
          id: `w-${prev.length + 1}-err`,
          role: "agent",
          text: "Network error while contacting Flowstate AI.",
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

  const gwsReady = Boolean(gwsStatus?.installed && gwsStatus?.authenticated);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Flowstate AI Chatbot"
          className={`flex flex-col overflow-hidden rounded-2xl border border-[#dce8e3] bg-white shadow-[0_18px_45px_rgba(10,10,10,0.16)] transition-all duration-200 ${
            enlarged
              ? "h-[calc(100vh-100px)] w-[min(780px,calc(100vw-32px))]"
              : "h-[min(540px,calc(100vh-110px))] w-[min(395px,calc(100vw-24px))]"
          }`}
        >
          <header className="flex items-center justify-between gap-2 border-b border-[#eceeed] bg-[#f4f8f6] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#267d61] text-sm font-bold text-white">
                ✳
              </span>
              <div>
                <h2 className="text-xs font-bold text-[#0a0a0a]">Flowstate AI Chatbot</h2>
                <p className="flex items-center gap-1.5 text-[11px] text-[#565b59]">
                  <span
                    className={`inline-block h-1.5 w-1.5 rounded-full ${
                      gwsReady ? "bg-[#267d61]" : "bg-[#6e7471]"
                    }`}
                  />
                  {gwsReady
                    ? "gws CLI · Auto (Gemini → Groq)"
                    : "Auto (Gemini → Groq)"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEnlarged((prev) => !prev)}
                aria-label={enlarged ? "Restore chatbot size" : "Enlarge chatbot"}
                aria-pressed={enlarged}
                className="rounded-md border border-[#d5dbd8] bg-white px-2 py-1 text-[11px] font-semibold text-[#0a0a0a] transition hover:border-[#267d61] hover:text-[#267d61]"
              >
                {enlarged ? "Restore ⤡" : "Enlarge ⤢"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setEnlarged(false);
                }}
                aria-label="Close AI Chatbot"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#d5dbd8] bg-white text-xs font-bold text-[#0a0a0a] transition hover:border-[#0a0a0a]"
              >
                ✕
              </button>
            </div>
          </header>

          <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#0a0a0a] text-white"
                      : "border border-[#dce8e3] bg-[#f4f8f6] text-[#0a0a0a]"
                  }`}
                >
                  <p>{msg.text}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    {msg.source && (
                      <span className="text-[10px] font-semibold text-[#267d61]">
                        {msg.source}
                      </span>
                    )}
                    {msg.draftId && (
                      <Link
                        href="/workspace/inbox"
                        onClick={() => setOpen(false)}
                        className="text-[10px] font-bold text-[#0a0a0a] underline decoration-[#267d61] underline-offset-2 hover:text-[#267d61]"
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
                        className="text-[10px] font-bold text-[#0a0a0a] underline decoration-[#267d61] underline-offset-2 hover:text-[#267d61]"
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
                <div className="rounded-2xl border border-[#dce8e3] bg-[#f4f8f6] px-4 py-3">
                  <TypingDots />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#eceeed] bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={submitting}
              placeholder="Ask AI to draft an email (saved before sending)..."
              className="flex-1 rounded-xl border border-[#d5dbd8] bg-white px-3 py-2 text-xs text-[#0a0a0a] outline-none focus:border-[#267d61] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={submitting}
              className="ws-btn-teal !min-h-[34px] !px-3 !text-xs shrink-0 disabled:opacity-60"
            >
              {submitting ? "..." : "Send ↑"}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => {
          if (open) setEnlarged(false);
          setOpen((prev) => !prev);
        }}
        aria-label={open ? "Close AI Chatbot" : "Open AI Chatbot"}
        aria-expanded={open}
        className={`group relative flex items-center justify-center rounded-full transition hover:scale-105 ${
          open
            ? "h-12 w-12 bg-[#0a0a0a] text-white shadow-[0_10px_28px_rgba(10,10,10,0.28)]"
            : "h-[88px] w-[88px] bg-transparent"
        }`}
      >
        {open ? (
          <span className="text-lg font-bold leading-none">✕</span>
        ) : (
          <ChatbotIcon className="h-[88px] w-[88px] drop-shadow-[0_12px_24px_rgba(10,10,10,0.24)]" />
        )}
      </button>
    </div>
  );
}
