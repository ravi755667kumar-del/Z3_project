import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { type HistoryService, listActivityHistory } from "@/lib/store";

type AnalyticsRange = "7D" | "30D" | "90D" | "ALL";

const RANGE_DAYS: Record<Exclude<AnalyticsRange, "ALL">, number> = {
  "7D": 7,
  "30D": 30,
  "90D": 90,
};

const SERVICE_META: Record<HistoryService, { label: string; color: string }> = {
  gmail: { label: "Gmail", color: "#d9534f" },
  calendar: { label: "Google Calendar", color: "#3b82f6" },
  meet: { label: "Google Meet", color: "#267d61" },
  docs: { label: "Google Docs", color: "#1a73e8" },
  agent: { label: "AI Chatbot", color: "#0a0a0a" },
  settings: { label: "Settings", color: "#6e7471" },
};

const ALL_SERVICES: HistoryService[] = [
  "gmail",
  "calendar",
  "meet",
  "docs",
  "agent",
  "settings",
];

function toDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toShortLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function parseRange(value: string | null): AnalyticsRange {
  const upper = (value ?? "7D").toUpperCase();
  if (upper === "30D" || upper === "90D" || upper === "ALL") return upper;
  return "7D";
}

function heatLevel(count: number, maxCount: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || maxCount <= 0) return 0;
  const ratio = count / maxCount;
  if (ratio >= 0.75) return 4;
  if (ratio >= 0.5) return 3;
  if (ratio >= 0.25) return 2;
  return 1;
}

export async function GET(request: NextRequest) {
  await connection();
  const range = parseRange(request.nextUrl.searchParams.get("range"));

  const history = await listActivityHistory({ limit: 300 });
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const rangeStart =
    range === "ALL"
      ? null
      : new Date(todayStart.getTime() - (RANGE_DAYS[range] - 1) * 24 * 60 * 60 * 1000);

  const inRange = history.items.filter((item) => {
    if (!rangeStart) return true;
    const d = new Date(item.createdAt);
    return !Number.isNaN(d.getTime()) && d.getTime() >= rangeStart.getTime();
  });

  const serviceCounts = new Map<HistoryService, number>();
  for (const s of ALL_SERVICES) serviceCounts.set(s, 0);

  const actionCounts = new Map<string, number>();
  const dayCounts = new Map<string, number>();
  const allDayCounts = new Map<string, number>();
  let chatbotInteractions = 0;

  for (const item of history.items) {
    const d = new Date(item.createdAt);
    if (!Number.isNaN(d.getTime())) {
      const k = toDateKey(d);
      allDayCounts.set(k, (allDayCounts.get(k) ?? 0) + 1);
    }
  }

  for (const item of inRange) {
    serviceCounts.set(item.service, (serviceCounts.get(item.service) ?? 0) + 1);
    actionCounts.set(item.action, (actionCounts.get(item.action) ?? 0) + 1);
    if (item.service === "agent" || item.metadata?.via === "chatbot") {
      chatbotInteractions += 1;
    }
    const d = new Date(item.createdAt);
    if (!Number.isNaN(d.getTime())) {
      const k = toDateKey(d);
      dayCounts.set(k, (dayCounts.get(k) ?? 0) + 1);
    }
  }

  const totalInteractions = inRange.length;
  const byService = ALL_SERVICES.map((service) => {
    const count = serviceCounts.get(service) ?? 0;
    const percent =
      totalInteractions > 0 ? Math.round((count / totalInteractions) * 100) : 0;
    return {
      service,
      label: SERVICE_META[service].label,
      color: SERVICE_META[service].color,
      count,
      percent,
    };
  }).sort((a, b) => b.count - a.count);

  const toolsUsedCount = byService.filter((entry) => entry.count > 0).length;
  const mostUsedTool =
    totalInteractions > 0 && byService[0]?.count > 0 ? byService[0] : null;

  const byAction = Array.from(actionCounts.entries())
    .map(([action, count]) => ({
      action,
      count,
      percent:
        totalInteractions > 0 ? Math.round((count / totalInteractions) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const seriesDays =
    range === "ALL"
      ? (() => {
          const validDates = inRange
            .map((item) => new Date(item.createdAt))
            .filter((d) => !Number.isNaN(d.getTime()))
            .sort((a, b) => a.getTime() - b.getTime());
          if (validDates.length === 0) return 7;
          const earliest = new Date(
            validDates[0].getFullYear(),
            validDates[0].getMonth(),
            validDates[0].getDate()
          );
          const diffDays =
            Math.floor((todayStart.getTime() - earliest.getTime()) / (24 * 60 * 60 * 1000)) + 1;
          return Math.min(Math.max(diffDays, 7), 90);
        })()
      : RANGE_DAYS[range];

  const dailySeries: Array<{ date: string; label: string; count: number }> = [];
  for (let i = seriesDays - 1; i >= 0; i -= 1) {
    const day = new Date(todayStart.getTime() - i * 24 * 60 * 60 * 1000);
    const key = toDateKey(day);
    dailySeries.push({
      date: key,
      label: toShortLabel(day),
      count: dayCounts.get(key) ?? 0,
    });
  }

  const heatmapRaw: Array<{ date: string; label: string; count: number }> = [];
  let maxHeat = 0;
  for (let i = 27; i >= 0; i -= 1) {
    const day = new Date(todayStart.getTime() - i * 24 * 60 * 60 * 1000);
    const key = toDateKey(day);
    const count = allDayCounts.get(key) ?? 0;
    if (count > maxHeat) maxHeat = count;
    heatmapRaw.push({ date: key, label: toShortLabel(day), count });
  }
  const heatmap28 = heatmapRaw.map((entry) => ({
    ...entry,
    level: heatLevel(entry.count, maxHeat),
  }));

  const peakDay = dailySeries.reduce<{ date: string; label: string; count: number } | null>(
    (best, cur) => (!best || cur.count > best.count ? cur : best),
    null
  );

  const insight =
    totalInteractions === 0
      ? "No interactions recorded in this range yet. Use the AI chatbot, Gmail, Calendar, Meet, or Docs to populate real usage stats."
      : `${mostUsedTool ? `Top tool: ${mostUsedTool.label} (${mostUsedTool.percent}% of activity).` : ""} ${
          peakDay && peakDay.count > 0
            ? `Peak day: ${peakDay.label} with ${peakDay.count} interaction${peakDay.count === 1 ? "" : "s"}.`
            : ""
        }`.trim();

  const recent = inRange.slice(0, 6).map((item) => ({
    id: item.id,
    service: item.service,
    label: SERVICE_META[item.service]?.label ?? item.service,
    color: SERVICE_META[item.service]?.color ?? "#267d61",
    action: item.action,
    title: item.title,
    status: item.status,
    createdAt: item.createdAt,
  }));

  return NextResponse.json({
    range,
    storageMode: history.storageMode,
    error: history.error,
    totalInteractions,
    allTimeInteractions: history.items.length,
    chatbotInteractions,
    activeDays: dayCounts.size,
    toolsUsedCount,
    mostUsedTool,
    byService,
    byAction,
    dailySeries,
    heatmap28,
    recent,
    insight,
  });
}
