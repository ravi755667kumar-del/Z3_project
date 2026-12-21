"use client";

import { useState } from "react";

const initialRows = [
  {
    id: "s1",
    sheet: "Weekly Revenue Tracker",
    metric: "$48,290",
    change: "+18.6%",
    schedule: "Every 30 mins",
    owner: "Finance · Matplotlib",
  },
  {
    id: "s2",
    sheet: "Q4 Client Renewal Pipeline",
    metric: "$142,000",
    change: "+12.4%",
    schedule: "Real-time",
    owner: "Revenue Ops",
  },
  {
    id: "s3",
    sheet: "Support Resolution SLA",
    metric: "98.4%",
    change: "+2.1%",
    schedule: "Hourly",
    owner: "Zendesk Sync",
  },
  {
    id: "s4",
    sheet: "Team Focus Hours Reclaimed",
    metric: "31.5 hrs",
    change: "+6.2 hrs",
    schedule: "Daily 8:00 AM",
    owner: "Calendar Agent",
  },
];

export default function SheetsPage() {
  const [syncedAt, setSyncedAt] = useState("9:28 AM");
  const [syncing, setSyncing] = useState(false);

  function triggerSync() {
    setSyncing(true);
    setSyncedAt("Just now");
    setTimeout(() => setSyncing(false), 350);
  }

  return (
    <div className="space-y-6">
      <div className="ws-card flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="ws-kicker">GOOGLE SHEETS · ON AUTOPILOT</span>
          <h2 className="mt-1 text-lg font-bold text-[#0a0a0a]">
            Automated Spreadsheets &amp; Live Metrics
          </h2>
          <p className="mt-0.5 text-xs text-[#565b59]">
            Last synchronized across all connected data sources: <strong>{syncedAt}</strong>
          </p>
        </div>
        <button type="button" onClick={triggerSync} className="ws-btn-teal">
          {syncing ? "Syncing..." : "Sync All Sheets ↻"}
        </button>
      </div>

      <div className="ws-card overflow-x-auto !p-0">
        <table className="w-full min-w-[620px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#e4e7e6] bg-[#f8faf9] text-[11px] font-bold uppercase tracking-wider text-[#565b59]">
              <th className="px-5 py-3.5">Spreadsheet</th>
              <th className="px-5 py-3.5">Latest Value</th>
              <th className="px-5 py-3.5">Trend</th>
              <th className="px-5 py-3.5">Sync Cadence</th>
              <th className="px-5 py-3.5">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eff1f0]">
            {initialRows.map((row) => (
              <tr key={row.id} className="hover:bg-[#f6f9f8]">
                <td className="px-5 py-4 font-semibold text-[#0a0a0a]">{row.sheet}</td>
                <td className="px-5 py-4 font-bold text-[#0a0a0a]">{row.metric}</td>
                <td className="px-5 py-4">
                  <span className="ws-pill">{row.change}</span>
                </td>
                <td className="px-5 py-4 text-xs text-[#565b59]">{row.schedule}</td>
                <td className="px-5 py-4 text-xs font-medium text-[#267d61]">{row.owner}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
