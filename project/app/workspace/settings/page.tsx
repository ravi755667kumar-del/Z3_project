"use client";

import { useEffect, useState } from "react";

export default function SettingsPage() {
  const [autonomy, setAutonomy] = useState<"review" | "balanced" | "auto">("review");
  const [dailyDigest, setDailyDigest] = useState(true);
  const [meetingNotes, setMeetingNotes] = useState(true);
  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            settings?: {
              autonomy: "review" | "balanced" | "auto";
              dailyDigest: boolean;
              meetingNotes: boolean;
            };
          } | null
        ) => {
          if (!active || !data?.settings) return;
          setAutonomy(data.settings.autonomy);
          setDailyDigest(data.settings.dailyDigest);
          setMeetingNotes(data.settings.meetingNotes);
        }
      )
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  async function handleSave() {
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ autonomy, dailyDigest, meetingNotes }),
    }).catch(() => undefined);

    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2000);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <section className="ws-card space-y-4">
        <div>
          <span className="ws-kicker">AGENT AUTONOMY</span>
          <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">Approval &amp; Execution Mode</h2>
          <p className="mt-1 text-xs text-[#565b59]">
            Control how Flowstate executes actions via gws CLI across Gmail, Calendar, Meet, Docs, and Drive.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            {
              id: "review" as const,
              title: "Review First",
              desc: "Save email drafts in Gmail & Inbox for your approval.",
            },
            {
              id: "balanced" as const,
              title: "Balanced Flow",
              desc: "Auto-sync notes & docs; ask on external emails.",
            },
            {
              id: "auto" as const,
              title: "Full Autopilot",
              desc: "Save draft first, then send automatically once complete.",
            },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setAutonomy(mode.id)}
              className={`rounded-xl border p-4 text-left transition ${
                autonomy === mode.id
                  ? "border-[#267d61] bg-[#eaf4f0]"
                  : "border-[#e4e7e6] bg-white hover:border-[#0a0a0a]"
              }`}
            >
              <strong className="block text-sm font-bold text-[#0a0a0a]">{mode.title}</strong>
              <p className="mt-1 text-xs text-[#565b59]">{mode.desc}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="ws-card space-y-4">
        <div>
          <span className="ws-kicker">NOTIFICATIONS</span>
          <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">Workspace Digests</h2>
        </div>

        <div className="divide-y divide-[#eff1f0]">
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <strong className="block text-sm font-semibold text-[#0a0a0a]">
                Morning Briefing (8:30 AM)
              </strong>
              <small className="text-xs text-[#565b59]">
                Daily summary of urgent Gmail threads and Calendar conflicts.
              </small>
            </div>
            <button
              type="button"
              onClick={() => setDailyDigest((v) => !v)}
              className={dailyDigest ? "ws-btn-teal !min-h-[32px] !px-3.5 !text-xs" : "ws-btn-outline !min-h-[32px] !px-3.5 !text-xs"}
            >
              {dailyDigest ? "On" : "Off"}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <strong className="block text-sm font-semibold text-[#0a0a0a]">
                Auto-Share Google Meet Notes
              </strong>
              <small className="text-xs text-[#565b59]">
                Automatically save meeting takeaways into Drive after each call.
              </small>
            </div>
            <button
              type="button"
              onClick={() => setMeetingNotes((v) => !v)}
              className={meetingNotes ? "ws-btn-teal !min-h-[32px] !px-3.5 !text-xs" : "ws-btn-outline !min-h-[32px] !px-3.5 !text-xs"}
            >
              {meetingNotes ? "On" : "Off"}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button type="button" onClick={() => void handleSave()} className="ws-btn-teal">
            Save Preferences
          </button>
          {savedMessage && <span className="ws-pill">✓ Preferences saved</span>}
        </div>
      </section>
    </div>
  );
}
