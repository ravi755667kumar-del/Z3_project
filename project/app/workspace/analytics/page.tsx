"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type AnalyticsRange = "7D" | "30D" | "90D" | "ALL";

interface ServiceStat {
  service: string;
  label: string;
  color: string;
  count: number;
  percent: number;
}

interface ActionStat {
  action: string;
  count: number;
  percent: number;
}

interface DailyPoint {
  date: string;
  label: string;
  count: number;
}

interface HeatmapCell {
  date: string;
  label: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface RecentItem {
  id: string;
  service: string;
  label: string;
  color: string;
  action: string;
  title: string;
  status: string;
  createdAt: string;
}

interface AnalyticsPayload {
  range: AnalyticsRange;
  storageMode: "supabase" | "local";
  error: string | null;
  totalInteractions: number;
  allTimeInteractions: number;
  chatbotInteractions: number;
  activeDays: number;
  toolsUsedCount: number;
  mostUsedTool: ServiceStat | null;
  byService: ServiceStat[];
  byAction: ActionStat[];
  dailySeries: DailyPoint[];
  heatmap28: HeatmapCell[];
  recent: RecentItem[];
  insight: string;
}

function buildLineChart(series: DailyPoint[]): {
  linePath: string;
  areaPath: string;
  maxVal: number;
  points: Array<{ x: number; y: number; item: DailyPoint }>;
} {
  const width = 460;
  const height = 140;
  const padX = 10;
  const padTop = 14;
  const padBottom = 10;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;
  const maxVal = Math.max(1, ...series.map((d) => d.count));

  const points = series.map((item, idx) => {
    const x =
      series.length === 1 ? width / 2 : padX + (idx / (series.length - 1)) * usableW;
    const y = padTop + usableH - (item.count / maxVal) * usableH;
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), item };
  });

  if (points.length === 0) {
    return { linePath: "", areaPath: "", maxVal, points: [] };
  }

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`)
    .join(" ");
  const baseline = height - padBottom;
  const areaPath = `${linePath} L${points[points.length - 1].x} ${baseline} L${points[0].x} ${baseline} Z`;

  return { linePath, areaPath, maxVal, points };
}

function buildDonutGradient(byService: ServiceStat[]): string {
  const active = byService.filter((entry) => entry.count > 0);
  if (active.length === 0) {
    return "conic-gradient(#e8efec 0deg 360deg)";
  }
  const total = active.reduce((sum, entry) => sum + entry.count, 0);
  let cursor = 0;
  const stops = active.map((entry) => {
    const start = cursor;
    const sweep = (entry.count / total) * 360;
    cursor += sweep;
    return `${entry.color} ${start.toFixed(1)}deg ${cursor.toFixed(1)}deg`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>("7D");
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`/api/analytics?range=${range}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: AnalyticsPayload | null) => {
        if (active && payload) setData(payload);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [range, reloadTick]);

  const chart = buildLineChart(data?.dailySeries ?? []);
  const donutBg = buildDonutGradient(data?.byService ?? []);
  const firstLabel = data?.dailySeries[0]?.label ?? "";
  const midLabel =
    data && data.dailySeries.length > 2
      ? data.dailySeries[Math.floor(data.dailySeries.length / 2)]?.label ?? ""
      : "";
  const lastLabel =
    data && data.dailySeries.length > 1
      ? data.dailySeries[data.dailySeries.length - 1]?.label ?? ""
      : "";

  return (
    <div className="space-y-6">
      <div className="ws-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="ws-kicker">LIVE INTERACTION ANALYTICS</span>
          <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">
            User Activity &amp; Tool Usage
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={
              data?.storageMode === "supabase" ? "ws-pill" : "ws-pill ws-pill-dark"
            }
          >
            {data?.storageMode === "supabase"
              ? "Supabase Live Data"
              : loading
                ? "Loading..."
                : "Local Store"}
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
          <div className="flex gap-1 rounded-lg bg-[#f3f6f4] p-1">
            {(["7D", "30D", "90D", "ALL"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setLoading(true);
                  setRange(key);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                  range === key
                    ? "bg-[#267d61] text-white"
                    : "text-[#0a0a0a] hover:bg-[#e3eee9]"
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>

      {data?.error && (
        <div className="ws-card border-[#e5c7c7] bg-[#fdf4f4] text-xs font-medium text-[#8f2626]">
          {data.error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="ws-card">
          <span className="text-xs font-semibold text-[#565b59]">Total Interactions</span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <strong className="text-2xl font-bold tracking-tight text-[#0a0a0a]">
              {data ? data.totalInteractions : "—"}
            </strong>
            <span className="ws-pill">{range}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#6e7471]">
            {data ? `${data.allTimeInteractions} recorded all-time` : "Reading database..."}
          </p>
        </article>

        <article className="ws-card">
          <span className="text-xs font-semibold text-[#565b59]">AI Chatbot Usage</span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <strong className="text-2xl font-bold tracking-tight text-[#0a0a0a]">
              {data ? data.chatbotInteractions : "—"}
            </strong>
            <span className="ws-pill">Prompts &amp; Actions</span>
          </div>
          <p className="mt-1 text-[11px] text-[#6e7471]">
            {data && data.totalInteractions > 0
              ? `${Math.round((data.chatbotInteractions / data.totalInteractions) * 100)}% of total activity`
              : "Includes chat & chatbot actions"}
          </p>
        </article>

        <article className="ws-card">
          <span className="text-xs font-semibold text-[#565b59]">Most Used Tool</span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <strong className="truncate text-2xl font-bold tracking-tight text-[#0a0a0a]">
              {data?.mostUsedTool ? data.mostUsedTool.label : "None yet"}
            </strong>
            {data?.mostUsedTool && (
              <span className="ws-pill">{data.mostUsedTool.percent}%</span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-[#6e7471]">
            {data?.mostUsedTool
              ? `${data.mostUsedTool.count} interaction${data.mostUsedTool.count === 1 ? "" : "s"}`
              : "No tool activity yet"}
          </p>
        </article>

        <article className="ws-card">
          <span className="text-xs font-semibold text-[#565b59]">Active Days &amp; Tools</span>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <strong className="text-2xl font-bold tracking-tight text-[#0a0a0a]">
              {data ? data.activeDays : "—"}
            </strong>
            <span className="ws-pill">{data ? `${data.toolsUsedCount}/6 tools` : "—"}</span>
          </div>
          <p className="mt-1 text-[11px] text-[#6e7471]">
            Distinct days with recorded work
          </p>
        </article>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <article className="ws-card lg:col-span-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <span className="ws-kicker">INTERACTION TREND</span>
              <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">
                Daily User Activity
              </h3>
            </div>
            <span className="text-xs text-[#6e7471]">
              Peak: {chart.maxVal} / day ({range})
            </span>
          </div>

          <div className="mt-5 rounded-xl border border-[#eff1f0] bg-[#fbfcfb] p-3">
            <svg viewBox="0 0 460 140" className="h-44 w-full">
              <defs>
                <linearGradient id="wsUsageFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#267D61" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#267D61" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="10" y1="14" x2="450" y2="14" stroke="#e8efec" strokeDasharray="3 4" />
              <line x1="10" y1="72" x2="450" y2="72" stroke="#e8efec" strokeDasharray="3 4" />
              <line x1="10" y1="130" x2="450" y2="130" stroke="#e8efec" />
              {chart.areaPath && <path d={chart.areaPath} fill="url(#wsUsageFill)" />}
              {chart.linePath && (
                <path
                  d={chart.linePath}
                  fill="none"
                  stroke="#267D61"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
              {chart.points.length <= 31 &&
                chart.points.map((p) => (
                  <circle key={p.item.date} cx={p.x} cy={p.y} r="3.2" fill="#267D61">
                    <title>
                      {p.item.label}: {p.item.count} interaction
                      {p.item.count === 1 ? "" : "s"}
                    </title>
                  </circle>
                ))}
            </svg>
            <div className="mt-1 flex justify-between px-2 text-[11px] text-[#6e7471]">
              <span>{firstLabel}</span>
              <span>{midLabel}</span>
              <span>{lastLabel}</span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#f4f8f6] px-4 py-3 text-xs text-[#0a0a0a]">
            <span className="text-base text-[#267d61]">✳</span>
            <p>{data?.insight || "Loading usage insights..."}</p>
          </div>
        </article>

        <div className="space-y-6 lg:col-span-4">
          <article className="ws-card">
            <span className="ws-kicker">TOOLS USED MIX</span>
            <h3 className="mt-1 text-sm font-bold text-[#0a0a0a]">Share by Tool</h3>
            <div
              className="mx-auto my-5 flex h-28 w-28 items-center justify-center rounded-full"
              style={{ background: donutBg }}
              role="img"
              aria-label="Tool usage donut chart"
            >
              <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-white text-center shadow-xs">
                <strong className="text-sm font-bold text-[#0a0a0a]">
                  {data?.totalInteractions ?? 0}
                </strong>
                <span className="text-[9px] text-[#6e7471]">events</span>
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              {(data?.byService ?? []).map((entry) => (
                <div key={entry.service} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#0a0a0a]">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    {entry.label}
                  </span>
                  <span className="font-semibold text-[#565b59]">
                    {entry.count} ({entry.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </article>

          <article className="ws-card">
            <span className="ws-kicker">LAST 28 DAYS</span>
            <h3 className="mt-1 text-sm font-bold text-[#0a0a0a]">Activity Heatmap</h3>
            <div className="home-heatmap !my-4">
              {(data?.heatmap28 ?? []).map((cell) => (
                <i
                  key={cell.date}
                  className={`heat-${cell.level}`}
                  title={`${cell.label}: ${cell.count} interaction${cell.count === 1 ? "" : "s"}`}
                />
              ))}
            </div>
            <div className="heat-days !text-[11px]">
              <span>{data?.heatmap28[0]?.label ?? "4w ago"}</span>
              <span>{data?.heatmap28[13]?.label ?? "2w ago"}</span>
              <span>Today</span>
            </div>
          </article>
        </div>
      </div>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <article className="ws-card lg:col-span-6">
          <span className="ws-kicker">TOOL &amp; ACTION BREAKDOWN</span>
          <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">
            Top Interactions ({range})
          </h3>
          <div className="mt-4 space-y-3">
            {!data || data.byAction.length === 0 ? (
              <p className="rounded-xl border border-[#e4e7e6] bg-[#f9fbfa] p-3 text-xs text-[#565b59]">
                No recorded actions yet. Try chatting with the AI FAB, drafting an email, booking a meeting, or creating a Google Doc.
              </p>
            ) : (
              data.byAction.map((entry) => (
                <div key={entry.action} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0a0a0a]">{entry.action}</span>
                    <span className="text-[#565b59]">
                      {entry.count} ({entry.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#eff1f0]">
                    <div
                      className="h-full rounded-full bg-[#267d61]"
                      style={{ width: `${Math.max(entry.percent, 4)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="ws-card lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="ws-kicker">RECENT ACTIVITY</span>
              <h3 className="mt-1 text-base font-bold text-[#0a0a0a]">
                Latest Tool Interactions
              </h3>
            </div>
            <Link
              href="/workspace/history"
              className="text-xs font-semibold text-[#267d61] hover:underline"
            >
              Full History →
            </Link>
          </div>
          <div className="mt-4 space-y-2.5">
            {!data || data.recent.length === 0 ? (
              <p className="rounded-xl border border-[#e4e7e6] bg-[#f9fbfa] p-3 text-xs text-[#565b59]">
                Your latest tool events will appear here automatically as you work.
              </p>
            ) : (
              data.recent.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#e4e7e6] bg-[#f9fbfa] px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <strong className="truncate text-[#0a0a0a]">{item.title}</strong>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#565b59]">
                      {item.label} · {item.action}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-[#6e7471]">
                    {formatTime(item.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
