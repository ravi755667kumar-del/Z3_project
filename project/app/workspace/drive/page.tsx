"use client";

import { useState } from "react";

const driveFiles = [
  {
    id: "d1",
    name: "Q4 Enterprise Renewal Proposal.docx",
    folder: "Proposals",
    updated: "2 mins ago",
    summary: "Updated pricing table for 12 additional Northstar seats.",
  },
  {
    id: "d2",
    name: "Design & Product Sync — Meeting Notes",
    folder: "Meeting Notes",
    updated: "28 mins ago",
    summary: "Auto-captured transcript summary and 5 owner action items.",
  },
  {
    id: "d3",
    name: "Weekly Revenue & Growth Report.pdf",
    folder: "Reports",
    updated: "1 hour ago",
    summary: "Exported Matplotlib charts showing +18.6% weekly growth.",
  },
  {
    id: "d4",
    name: "2026 Operations Automation Playbook",
    folder: "Proposals",
    updated: "Yesterday",
    summary: "Cross-stack workflows connecting Shopify, Slack, and Zendesk.",
  },
];

export default function DrivePage() {
  const [query, setQuery] = useState("");
  const [folder, setFolder] = useState("All");

  const filtered = driveFiles.filter((file) => {
    const matchesFolder = folder === "All" || file.folder === folder;
    const matchesQuery =
      file.name.toLowerCase().includes(query.toLowerCase()) ||
      file.summary.toLowerCase().includes(query.toLowerCase());
    return matchesFolder && matchesQuery;
  });

  return (
    <div className="space-y-5">
      <div className="ws-card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search organized Google Drive files..."
          className="w-full rounded-xl border border-[#d5dbd8] bg-white px-3.5 py-2 text-sm text-[#0a0a0a] outline-none focus:border-[#267d61] sm:max-w-sm"
        />
        <div className="flex flex-wrap gap-2">
          {["All", "Proposals", "Meeting Notes", "Reports"].map((cat) => (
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((file) => (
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
              <span className="text-xs font-medium text-[#267d61]">Indexed by Flowstate</span>
              <span className="text-xs font-semibold text-[#0a0a0a]">Google Drive</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
