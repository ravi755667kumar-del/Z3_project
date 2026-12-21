"use client";

import { useState } from "react";

const periodData = {
  "7D": {
    total: "$48,290",
    delta: "↗ 18.6%",
    path: "M0 119 C25 109 37 112 65 98 S107 101 132 84 S170 81 198 90 S238 67 263 70 S300 57 328 62 S371 32 395 41 S435 18 460 9",
    insight: "Friday's campaign drove your biggest lift this week.",
  },
  "30D": {
    total: "$186,420",
    delta: "↗ 24.1%",
    path: "M0 128 C35 118 55 102 90 95 S145 90 180 76 S230 82 270 60 S330 48 370 36 S420 20 460 12",
    insight: "Enterprise seat expansions lifted recurring revenue by 24.1%.",
  },
  "90D": {
    total: "$512,800",
    delta: "↗ 31.4%",
    path: "M0 135 C45 126 80 112 125 102 S190 88 235 72 S300 58 355 40 S415 24 460 8",
    insight: "Automated follow-ups boosted quarterly retention across all tiers.",
  },
};

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<"7D" | "30D" | "90D">("7D");
  const current = periodData[period];

  return (
    <div className="space-y-6">
      <div className="ws-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="ws-kicker">MATPLOTLIB · SEABORN · PANDAS</span>
          <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">
            Data-Driven Insights &amp; Visualizations
          </h2>
        </div>
        <div className="flex gap-1.5 rounded-lg bg-[#f3f6f4] p-1">
          {(["7D", "30D", "90D"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-bold ${
                period === key
                  ? "bg-[#267d61] text-white"
                  : "text-[#0a0a0a] hover:bg-[#e3eee9]"
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <article className="ws-card lg:col-span-8">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <span className="ws-kicker">REVENUE PERFORMANCE</span>
              <div className="mt-1 flex items-baseline gap-2.5">
                <strong className="text-3xl font-bold tracking-tight text-[#0a0a0a]">
                  {current.total}
                </strong>
                <span className="ws-pill">{current.delta}</span>
              </div>
            </div>
            <span className="text-xs text-[#6e7471]">Range: {period}</span>
          </div>

          <div className="mt-6 h-48 w-full rounded-xl border border-[#eff1f0] bg-[#fbfcfb] p-3">
            <svg viewBox="0 0 460 150" preserveAspectRatio="none" className="h-full w-full">
              <defs>
                <linearGradient id="wsRevFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#267D61" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#267D61" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${current.path} V150 H0 Z`} fill="url(#wsRevFill)" />
              <path
                d={current.path}
                fill="none"
                stroke="#267D61"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>

          <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-[#f4f8f6] px-4 py-3 text-xs text-[#0a0a0a]">
            <span className="text-base text-[#267d61]">✳</span>
            <p>
              <strong>Agent insight:</strong> {current.insight}
            </p>
          </div>
        </article>

        <div className="space-y-6 lg:col-span-4">
          <article className="ws-card">
            <span className="ws-kicker">MATPLOTLIB · PIE PLOT</span>
            <h3 className="mt-1 text-sm font-bold text-[#0a0a0a]">Revenue Mix</h3>
            <div className="home-pie !my-5 !h-24 !w-24" />
            <div className="pie-key !text-xs">
              <span>● Product 42%</span>
              <span>● Services 28%</span>
              <span>● Other 30%</span>
            </div>
          </article>

          <article className="ws-card">
            <span className="ws-kicker">SEABORN · HEATMAP</span>
            <h3 className="mt-1 text-sm font-bold text-[#0a0a0a]">Weekly Activity</h3>
            <div className="home-heatmap !my-4">
              {Array.from({ length: 28 }, (_, index) => (
                <i
                  key={index}
                  className={`heat-${(index * 3 + Math.floor(index / 4)) % 5}`}
                />
              ))}
            </div>
            <div className="heat-days !text-[11px]">
              <span>Mon</span>
              <span>Wed</span>
              <span>Fri</span>
              <span>Sun</span>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
