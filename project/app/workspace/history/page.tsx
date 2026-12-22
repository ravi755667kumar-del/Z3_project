"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { WorkspaceMark } from "../../_components/WorkspaceMark";

type HistoryService = "all" | "gmail" | "calendar" | "meet" | "docs" | "settings";

interface HistoryEntry {
  id: string;
  service: Exclude<HistoryService, "all"> | "agent";
  action: string;
  title: string;
  detail: string;
  status: string;
  linkUrl?: string;
  createdAt: string;
}

const SERVICE_TABS: Array<{ id: HistoryService; label: string }> = [
  { id: "all", label: "All" },
  { id: "gmail", label: "Gmail" },
  { id: "calendar", label: "Calendar" },
  { id: "meet", label: "Meet" },
  { id: "docs", label: "Docs" },
  { id: "settings", label: "Settings" },
];

function formatDateHeading(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown Date";
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimeStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatFullDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function renderServiceIcon(service: HistoryEntry["service"]) {
  if (service === "gmail" || service === "calendar" || service === "meet" || service === "docs") {
    return <WorkspaceMark kind={service} />;
  }
  return <span className="text-xs font-bold text-[#267d61]">✳</span>;
}

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [service, setService] = useState<HistoryService>("all");
  const [dateFilter, setDateFilter] = useState("");
  const [queryInput, setQueryInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [storageMode, setStorageMode] = useState<"supabase" | "local" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ service });
    if (dateFilter) params.set("date", dateFilter);
    if (submittedQuery.trim()) params.set("q", submittedQuery.trim());

    fetch(`/api/history?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            items?: HistoryEntry[];
            storageMode?: "supabase" | "local";
            error?: string | null;
          } | null
        ) => {
          if (!active || !data) return;
          setItems(data.items ?? []);
          setStorageMode(data.storageMode ?? "local");
          setError(data.error ?? null);
        }
      )
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [service, dateFilter, submittedQuery, reloadTick]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, HistoryEntry[]>();
    for (const item of items) {
      const heading = formatDateHeading(item.createdAt);
      const bucket = groups.get(heading);
      if (bucket) {
        bucket.push(item);
      } else {
        groups.set(heading, [item]);
      }
    }
    return Array.from(groups.entries());
  }, [items]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSubmittedQuery(queryInput.trim());
    setReloadTick((n) => n + 1);
  }

  return (
    <div className="space-y-5">
      <div className="ws-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {SERVICE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setLoading(true);
                  setService(tab.id);
                }}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  service === tab.id
                    ? "bg-[#267d61] text-white"
                    : "border border-[#e4e7e6] bg-white text-[#0a0a0a] hover:border-[#267d61]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                storageMode === "supabase" ? "ws-pill !bg-[#267d61] !text-white" : "ws-pill ws-pill-dark"
              }
            >
              {storageMode === "supabase"
                ? "Supabase Connected"
                : "Local Store (Add Supabase Keys)"}
            </span>
            <span className="ws-pill">{items.length} records</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-[#eff1f0] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <form onSubmit={handleSearch} className="flex w-full gap-2 sm:max-w-md">
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search emails, meetings, docs, actions..."
              className="flex-1 rounded-xl border border-[#d5dbd8] bg-white px-3.5 py-2 text-xs text-[#0a0a0a] outline-none focus:border-[#267d61]"
            />
            <button type="submit" className="ws-btn-teal !min-h-[34px] !px-3.5 !text-xs">
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#565b59]">
              Date
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setLoading(true);
                  setDateFilter(e.target.value);
                }}
                className="rounded-lg border border-[#d5dbd8] bg-white px-2.5 py-1.5 text-xs font-normal text-[#0a0a0a] outline-none focus:border-[#267d61]"
              />
            </label>
            {dateFilter && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setDateFilter("");
                }}
                className="text-xs font-semibold text-[#267d61] hover:underline"
              >
                Clear Date
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadTick((n) => n + 1);
              }}
              className="ws-btn-outline !min-h-[32px] !px-3 !text-xs"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      {storageMode === "local" && (
        <div className="ws-card border-[#dce8e3] bg-[#f4f8f6] text-xs text-[#0a0a0a]">
          <strong className="font-semibold text-[#267d61]">Supabase Setup Pending:</strong> Paste{" "}
          <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code> into{" "}
          <code>.env</code> and run <code>supabase/schema.sql</code> in Supabase SQL Editor. Until
          then, history is saved locally in <code>.flowstate-data.json</code>.
        </div>
      )}

      {error && (
        <div className="ws-card border-[#e5c7c7] bg-[#fdf4f4] text-xs font-medium text-[#8f2626]">
          {error}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="ws-card text-xs text-[#565b59]">Loading activity history...</div>
      ) : groupedByDate.length === 0 ? (
        <div className="ws-card text-sm text-[#565b59]">
          No history records found for the selected filter. Draft/send an email, book a Calendar +
          Meet event, create a Google Doc, or update Settings — every action will appear here by
          date and time.
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map(([dateLabel, entries]) => (
            <section key={dateLabel} className="ws-card">
              <div className="flex items-center justify-between border-b border-[#eceeed] pb-3">
                <div>
                  <span className="ws-kicker">DATE</span>
                  <h2 className="mt-0.5 text-base font-bold text-[#0a0a0a]">{dateLabel}</h2>
                </div>
                <span className="ws-pill">{entries.length} actions</span>
              </div>

              <div className="divide-y divide-[#eff1f0]">
                {entries.map((entry) => {
                  const isExternal = entry.linkUrl?.startsWith("http");
                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e4e7e6] bg-white p-2">
                          {renderServiceIcon(entry.service)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#eaf4f0] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1b5e48]">
                              {entry.service}
                            </span>
                            <span className="text-xs font-bold text-[#267d61]">
                              {entry.action}
                            </span>
                            <span className="text-[11px] font-medium text-[#6e7471]">
                              {formatTimeStamp(entry.createdAt)}
                            </span>
                          </div>
                          <h3 className="mt-1 truncate text-sm font-bold text-[#0a0a0a]">
                            {entry.title}
                          </h3>
                          {entry.detail && (
                            <p className="mt-0.5 truncate text-xs text-[#565b59]">{entry.detail}</p>
                          )}
                          <p className="mt-1 text-[11px] text-[#6e7471]">
                            {formatFullDateTime(entry.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={
                            entry.status === "sent" || entry.status === "booked"
                              ? "ws-pill !bg-[#267d61] !text-white capitalize"
                              : "ws-pill capitalize"
                          }
                        >
                          {entry.status}
                        </span>
                        {entry.linkUrl &&
                          (isExternal ? (
                            <a
                              href={entry.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ws-btn-outline !min-h-[30px] !px-2.5 !text-xs"
                            >
                              Open ↗
                            </a>
                          ) : (
                            <Link
                              href={entry.linkUrl}
                              className="ws-btn-outline !min-h-[30px] !px-2.5 !text-xs"
                            >
                              View →
                            </Link>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
