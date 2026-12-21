"use client";

import { useState } from "react";

const events = [
  {
    id: "c1",
    time: "9:30 AM – 10:00 AM",
    title: "Design & Product Sync",
    platform: "Google Meet",
    notes: "Notes & 5 action items synced to Drive",
    status: "Completed",
  },
  {
    id: "c2",
    time: "11:00 AM – 12:30 PM",
    title: "Deep Work · Q4 Automation Specs",
    platform: "Focus Block",
    notes: "Protected by Flowstate Calendar Agent",
    status: "In Progress",
  },
  {
    id: "c3",
    time: "2:30 PM – 3:00 PM",
    title: "1:1 with Maya Lin",
    platform: "Google Meet",
    notes: "Prep brief attached automatically",
    status: "Upcoming",
  },
  {
    id: "c4",
    time: "4:00 PM – 4:45 PM",
    title: "Weekly Revenue & Pipeline Review",
    platform: "Google Meet",
    notes: "Sheets dashboard linked in description",
    status: "Upcoming",
  },
];

export default function CalendarPage() {
  const [optimized, setOptimized] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="ws-card lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceeed] pb-4">
          <div>
            <span className="ws-kicker">MONDAY AGENDA</span>
            <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">
              Google Calendar &amp; Meet Schedule
            </h2>
          </div>
          <span className="ws-pill">{events.length} blocks today</span>
        </div>

        <div className="mt-4 space-y-3">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#e4e7e6] p-4 sm:flex-row sm:items-center"
            >
              <div>
                <span className="text-xs font-bold text-[#267d61]">{ev.time}</span>
                <h3 className="mt-0.5 text-sm font-bold text-[#0a0a0a]">{ev.title}</h3>
                <p className="mt-0.5 text-xs text-[#565b59]">
                  {ev.platform} · {ev.notes}
                </p>
              </div>
              <span
                className={
                  ev.status === "In Progress"
                    ? "ws-pill ws-pill-dark shrink-0"
                    : "ws-pill shrink-0"
                }
              >
                {ev.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      <aside className="space-y-6 lg:col-span-4">
        <article className="ws-card">
          <span className="ws-kicker">✳ AI SCHEDULE OPTIMIZER</span>
          <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">
            Protect Afternoon Focus Block
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#565b59]">
            Batching your 4:00 PM sync right after your 1:1 leaves an uninterrupted 2-hour block on
            Tuesday morning.
          </p>
          <button
            type="button"
            onClick={() => setOptimized((prev) => !prev)}
            className={`${optimized ? "ws-btn-outline" : "ws-btn-teal"} mt-4 w-full`}
          >
            {optimized ? "✓ Focus Optimization Applied" : "Apply Smart Reschedule"}
          </button>
        </article>
      </aside>
    </div>
  );
}
