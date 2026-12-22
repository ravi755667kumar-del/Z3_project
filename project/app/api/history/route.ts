import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { type HistoryService, listActivityHistory } from "@/lib/store";

const ALLOWED_SERVICES = new Set<HistoryService>([
  "gmail",
  "calendar",
  "meet",
  "docs",
  "agent",
  "settings",
]);

export async function GET(request: NextRequest) {
  await connection();
  const serviceParam = request.nextUrl.searchParams.get("service")?.toLowerCase() ?? "all";
  const service: "all" | HistoryService = ALLOWED_SERVICES.has(
    serviceParam as HistoryService
  )
    ? (serviceParam as HistoryService)
    : "all";
  const date = request.nextUrl.searchParams.get("date")?.trim() || "";
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const limitParam = Number(request.nextUrl.searchParams.get("limit"));
  const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.min(limitParam, 300) : 100;

  const result = await listActivityHistory({ service, date, q, limit });

  return NextResponse.json({
    items: result.items,
    storageMode: result.storageMode,
    error: result.error,
  });
}
