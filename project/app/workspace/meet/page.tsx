"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface MeetEventItem {
  id: string;
  time: string;
  title: string;
  notes: string;
  status: string;
  meetLink?: string;
  htmlLink?: string;
  booked?: boolean;
}

interface MeetSpaceItem {
  id: string;
  meetingUri: string;
  meetingCode: string;
  createdAt: string;
}

interface ConferenceItem {
  name?: string;
  startTime?: string;
  endTime?: string;
  space?: string;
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

function formatTimestamp(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MeetPage() {
  const [bookedEvents, setBookedEvents] = useState<MeetEventItem[]>([]);
  const [events, setEvents] = useState<MeetEventItem[]>([]);
  const [meetSpaces, setMeetSpaces] = useState<MeetSpaceItem[]>([]);
  const [conferences, setConferences] = useState<ConferenceItem[]>([]);
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const [scopeError, setScopeError] = useState<string | null>(null);
  const [loginCommand, setLoginCommand] = useState("");
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string; url?: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/calendar")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            bookedEvents?: MeetEventItem[];
            events?: MeetEventItem[];
            meetSpaces?: MeetSpaceItem[];
            conferences?: ConferenceItem[];
            gwsStatus?: GwsStatusInfo;
            scopeError?: string | null;
            loginCommand?: string;
          } | null
        ) => {
          if (!active || !data) return;
          if (data.bookedEvents) setBookedEvents(data.bookedEvents);
          if (data.events) setEvents(data.events);
          if (data.meetSpaces) setMeetSpaces(data.meetSpaces);
          if (data.conferences) setConferences(data.conferences);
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

  async function handleCreateMeet() {
    if (creating) return;
    setCreating(true);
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
          text: data.error || "Could not create Google Meet room via gws CLI.",
        });
        return;
      }
      setMeetSpaces((prev) => [data.meetSpace!, ...prev]);
      setFeedback({
        kind: "ok",
        text: `Google Meet ready: ${data.meetSpace.meetingCode || data.meetSpace.meetingUri}`,
        url: data.meetSpace.meetingUri,
      });
    } catch {
      setFeedback({ kind: "error", text: "Network error while creating Google Meet room." });
    } finally {
      setCreating(false);
    }
  }

  async function copyLink(id: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  }

  const meetConnected = Boolean(
    gwsStatus?.installed && gwsStatus?.authenticated && gwsStatus?.services?.meet
  );

  const meetEvents = [
    ...bookedEvents.filter((ev) => Boolean(ev.meetLink)),
    ...events.filter((ev) => Boolean(ev.meetLink)),
  ];

  return (
    <div className="space-y-5">
      {scopeError && (
        <div className="ws-card border-[#dce8e3] bg-[#f4f8f6] text-xs text-[#0a0a0a]">
          <strong className="font-semibold text-[#267d61]">Google Meet Scope Needed:</strong>{" "}
          {scopeError}
          {loginCommand && (
            <code className="mt-2 block overflow-x-auto rounded-lg border border-[#d5dbd8] bg-white px-3 py-2 text-[11px]">
              {loginCommand}
            </code>
          )}
        </div>
      )}

      <div className="ws-card flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="ws-kicker">GOOGLE MEET · GWS CLI</span>
          <h2 className="mt-1 text-base font-bold text-[#0a0a0a]">
            Instant Meet Rooms &amp; Video Calls
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={meetConnected ? "ws-pill" : "ws-pill ws-pill-dark"}>
            {meetConnected ? "Meet Connected (gws)" : "Scope Setup Needed"}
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
          <Link href="/workspace/calendar" className="ws-btn-outline !min-h-[34px] !px-3 !text-xs">
            Open Calendar ↗
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="ws-card">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="ws-kicker">MEET LINKS ON CALENDAR</span>
                <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">
                  Scheduled Google Meet Calls
                </h3>
              </div>
              <span className="ws-pill">{meetEvents.length} calls</span>
            </div>

            <div className="mt-4 space-y-2.5">
              {loading && meetEvents.length === 0 ? (
                <p className="text-xs text-[#565b59]">Loading scheduled Google Meet calls...</p>
              ) : meetEvents.length === 0 ? (
                <p className="rounded-xl border border-[#e4e7e6] bg-[#f9fbfa] p-3 text-xs text-[#565b59]">
                  No Calendar events with Google Meet links found yet. Book a meeting in Calendar or ask the AI chatbot.
                </p>
              ) : (
                meetEvents.map((ev) => (
                  <article
                    key={ev.id}
                    className="rounded-xl border border-[#e4e7e6] bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-sm font-semibold text-[#0a0a0a]">
                        {ev.title}
                      </strong>
                      <span
                        className={`ws-pill ${
                          ev.booked ? "!bg-[#267d61] !text-white" : ""
                        }`}
                      >
                        {ev.booked ? "✓ Booked" : ev.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#267d61]">{ev.time}</p>
                    <p className="mt-1 text-xs text-[#565b59]">{ev.notes}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {ev.meetLink && (
                        <a
                          href={ev.meetLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ws-btn-teal !min-h-[30px] !px-3 !text-xs"
                        >
                          Join Google Meet ↗
                        </a>
                      )}
                      {ev.htmlLink && (
                        <a
                          href={ev.htmlLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ws-btn-outline !min-h-[30px] !px-3 !text-xs"
                        >
                          View in Calendar ↗
                        </a>
                      )}
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="ws-card">
            <span className="ws-kicker">RECENT CONFERENCES</span>
            <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">Meet Call Activity</h3>
            <div className="mt-3 space-y-2">
              {conferences.length === 0 ? (
                <p className="text-xs text-[#565b59]">
                  No completed Google Meet conference records returned yet.
                </p>
              ) : (
                conferences.map((conf, idx) => (
                  <div
                    key={conf.name || `conf-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4e7e6] bg-[#f9fbfa] px-3 py-2.5 text-xs"
                  >
                    <strong className="text-[#0a0a0a]">
                      {conf.space || conf.name || `Conference #${idx + 1}`}
                    </strong>
                    <span className="text-[#565b59]">
                      {formatTimestamp(conf.startTime) || "Recorded"}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6 lg:col-span-5">
          <article className="ws-card">
            <span className="ws-kicker">✳ INSTANT GOOGLE MEET</span>
            <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">Create Meet Room</h3>
            <p className="mt-1 text-xs text-[#565b59]">
              Creates a real Google Meet space via <code>gws meet spaces create</code> and saves it to your history.
            </p>
            <button
              type="button"
              disabled={creating}
              onClick={() => void handleCreateMeet()}
              className="ws-btn-teal mt-4 w-full disabled:opacity-60"
            >
              {creating ? "Creating Meet Room..." : "New Instant Google Meet"}
            </button>

            {feedback && (
              <div
                className={`mt-3 rounded-xl border px-3 py-2 text-xs font-medium ${
                  feedback.kind === "ok"
                    ? "border-[#cde2da] bg-[#eaf4f0] text-[#267d61]"
                    : "border-[#e5c7c7] bg-[#fdf4f4] text-[#8f2626]"
                }`}
              >
                <p>{feedback.text}</p>
                {feedback.url && (
                  <a
                    href={feedback.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block font-bold underline"
                  >
                    Join Google Meet ↗
                  </a>
                )}
              </div>
            )}
          </article>

          <article className="ws-card">
            <div className="flex items-center justify-between">
              <span className="ws-kicker">SAVED MEET ROOMS</span>
              <span className="ws-pill">{meetSpaces.length}</span>
            </div>
            <div className="mt-3 space-y-2">
              {meetSpaces.length === 0 ? (
                <p className="text-xs text-[#565b59]">
                  No instant Meet rooms created yet. Click &ldquo;New Instant Google Meet&rdquo; above.
                </p>
              ) : (
                meetSpaces.map((space) => (
                  <div
                    key={space.id}
                    className="rounded-xl border border-[#e4e7e6] bg-[#f9fbfa] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[#0a0a0a]">
                        {space.meetingCode || "Meet Room"}
                      </strong>
                      <span className="text-[11px] text-[#6e7471]">
                        {formatTimestamp(space.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-[#565b59]">
                      {space.meetingUri}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a
                        href={space.meetingUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ws-btn-teal !min-h-[28px] !px-2.5 !text-[11px]"
                      >
                        Join ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => void copyLink(space.id, space.meetingUri)}
                        className="ws-btn-outline !min-h-[28px] !px-2.5 !text-[11px]"
                      >
                        {copiedId === space.id ? "Copied ✓" : "Copy Link"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </article>
        </aside>
      </div>
    </div>
  );
}
