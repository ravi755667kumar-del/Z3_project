"use client";

import Link from "next/link";
import { useState } from "react";
import { WorkspaceMark } from "../_components/WorkspaceMark";

interface ActivityTask {
  id: string;
  app: string;
  title: string;
  detail: string;
  time: string;
  status: "done" | "pending";
}

const initialTasks: ActivityTask[] = [
  {
    id: "t1",
    app: "gmail",
    title: "Inbox, caught up",
    detail: "Replied to 4 client threads · 2 drafts awaiting quick sign-off",
    time: "9:41 AM",
    status: "pending",
  },
  {
    id: "t2",
    app: "calendar",
    title: "Your afternoon, reshuffled",
    detail: "Moved 1:1 with Maya to 2:30 PM to open a 90-min deep work block",
    time: "9:36 AM",
    status: "done",
  },
  {
    id: "t3",
    app: "sheets",
    title: "Weekly report is ready",
    detail: "Synced Q4 revenue numbers ($48,290) and refreshed chart summaries",
    time: "9:28 AM",
    status: "done",
  },
  {
    id: "t4",
    app: "meet",
    title: "Meeting notes packaged",
    detail: "Extracted 5 action items from Design Sync and shared to Drive",
    time: "9:05 AM",
    status: "pending",
  },
];

const stats = [
  { label: "Emails Handled", value: "24", delta: "+18% today" },
  { label: "Meetings Synced", value: "6", delta: "2 notes ready" },
  { label: "Files Organized", value: "18", delta: "Google Drive" },
  { label: "Time Reclaimed", value: "4.2 hrs", delta: "This week" },
];

export default function WorkspaceOverviewPage() {
  const [tasks, setTasks] = useState(initialTasks);
  const [filter, setFilter] = useState<"all" | "pending" | "done">("all");

  const visibleTasks = tasks.filter((task) =>
    filter === "all" ? true : task.status === filter
  );

  function toggleTask(id: string) {
    setTasks((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status: item.status === "done" ? "pending" : "done" }
          : item
      )
    );
  }

  return (
    <div className="space-y-6">
      <section className="ws-card flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <span className="ws-kicker">YOUR AI AGENT</span>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0a0a0a]">
            Good morning, Alex — your day is in flow.
          </h2>
          <p className="mt-1 text-sm text-[#565b59]">
            Flowstate cleared routine busywork across Gmail, Calendar, Meet, Docs, Drive, and Sheets.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("flowstate:open-chatbot"))}
            className="ws-btn-teal"
          >
            <span>✳</span> Open AI Agent
          </button>
          <Link href="/workspace/analytics" className="ws-btn-outline">
            View Insights ↗
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <article key={stat.label} className="ws-card">
            <span className="text-xs font-semibold text-[#565b59]">{stat.label}</span>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <strong className="text-2xl font-bold tracking-tight text-[#0a0a0a]">
                {stat.value}
              </strong>
              <span className="ws-pill">{stat.delta}</span>
            </div>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="ws-card lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eceeed] pb-4">
            <div>
              <span className="ws-kicker">TAKEN CARE OF</span>
              <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">
                Today&apos;s Workspace Activity
              </h3>
            </div>
            <div className="flex gap-1.5 rounded-lg bg-[#f3f6f4] p-1">
              {(["all", "pending", "done"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition ${
                    filter === tab
                      ? "bg-[#267d61] text-white"
                      : "text-[#0a0a0a] hover:bg-[#e6efeb]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#eff1f0]">
            {visibleTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e4e7e6] bg-white p-2">
                    <WorkspaceMark kind={task.app} />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <strong className="text-sm font-semibold text-[#0a0a0a]">
                        {task.title}
                      </strong>
                      <span className="text-xs text-[#6e7471]">{task.time}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#565b59]">{task.detail}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className={
                    task.status === "done"
                      ? "ws-pill shrink-0 cursor-pointer border-0"
                      : "ws-btn-outline shrink-0 !min-h-[32px] !px-3 !text-xs"
                  }
                >
                  {task.status === "done" ? "✓ Done" : "Approve"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <article className="ws-card">
            <span className="ws-kicker">AGENT INSIGHT</span>
            <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">
              Revenue is trending up (+18.6%)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#565b59]">
              Friday&apos;s campaign drove your biggest lift this week ($48,290 total). Sheets &amp;
              Matplotlib charts are refreshed.
            </p>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#dce8e3] bg-[#f4f8f6] p-3">
              <div>
                <span className="text-[11px] font-semibold text-[#267d61]">
                  WEEKLY PERFORMANCE
                </span>
                <div className="text-lg font-bold text-[#0a0a0a]">$48,290</div>
              </div>
              <Link href="/workspace/analytics" className="ws-btn-teal !min-h-[32px] !px-3 !text-xs">
                Explore Charts →
              </Link>
            </div>
          </article>

          <article className="ws-card">
            <div className="flex items-center justify-between">
              <span className="ws-kicker">CONNECTED APPS</span>
              <Link
                href="/workspace/integrations"
                className="text-xs font-semibold text-[#267d61] hover:underline"
              >
                Manage all
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {[
                { kind: "gmail", name: "Gmail", href: "/workspace/inbox", note: "4 threads triaged" },
                { kind: "calendar", name: "Google Calendar", href: "/workspace/calendar", note: "6 events today" },
                { kind: "meet", name: "Google Meet", href: "/workspace/meet", note: "Instant rooms & calls" },
                { kind: "docs", name: "Google Docs", href: "/workspace/docs", note: "Live notes & briefs" },
                { kind: "drive", name: "Google Drive", href: "/workspace/drive", note: "Synced 2m ago" },
                { kind: "sheets", name: "Google Sheets", href: "/workspace/sheets", note: "3 live reports" },
              ].map((app) => (
                <Link
                  key={app.kind}
                  href={app.href}
                  className="flex items-center justify-between rounded-xl border border-[#e4e7e6] p-2.5 transition hover:border-[#267d61] hover:bg-[#f4f8f6]"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e4e7e6] bg-white p-1.5">
                      <WorkspaceMark kind={app.kind} />
                    </span>
                    <span>
                      <strong className="block text-xs font-semibold text-[#0a0a0a]">
                        {app.name}
                      </strong>
                      <small className="text-[11px] text-[#636966]">{app.note}</small>
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-[#267d61]">Open →</span>
                </Link>
              ))}
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
