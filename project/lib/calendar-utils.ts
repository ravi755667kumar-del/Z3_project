/** Formats a Calendar event start/end ISO pair into a concise display label. */
export function formatEventTimeRange(start: string, end: string): string {
  if (!start) return "Scheduled";
  const startDate = new Date(start);
  if (Number.isNaN(startDate.getTime())) return start;

  const dayLabel = startDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const startTime = startDate.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  const endDate = end ? new Date(end) : null;
  if (endDate && !Number.isNaN(endDate.getTime())) {
    const endTime = endDate.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    return `${dayLabel} · ${startTime} – ${endTime}`;
  }
  return `${dayLabel} · ${startTime}`;
}
