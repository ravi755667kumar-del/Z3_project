import { NextResponse } from "next/server";
import { connection } from "next/server";
import {
  AutonomyMode,
  readFlowstateData,
  recordActivityHistory,
  updateFlowstateData,
} from "@/lib/store";

export async function GET() {
  await connection();
  const data = await readFlowstateData();
  return NextResponse.json({ settings: data.settings });
}

export async function POST(request: Request) {
  let body: {
    autonomy?: AutonomyMode;
    dailyDigest?: boolean;
    meetingNotes?: boolean;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const allowedModes: AutonomyMode[] = ["review", "balanced", "auto"];
  const nextAutonomy =
    body.autonomy && allowedModes.includes(body.autonomy)
      ? body.autonomy
      : undefined;

  const updated = await updateFlowstateData((current) => ({
    ...current,
    settings: {
      autonomy: nextAutonomy ?? current.settings.autonomy,
      dailyDigest:
        typeof body.dailyDigest === "boolean"
          ? body.dailyDigest
          : current.settings.dailyDigest,
      meetingNotes:
        typeof body.meetingNotes === "boolean"
          ? body.meetingNotes
          : current.settings.meetingNotes,
    },
  }));

  await recordActivityHistory({
    service: "settings",
    action: "Settings Updated",
    title: `Autonomy: ${updated.settings.autonomy}`,
    detail: `Daily digest: ${updated.settings.dailyDigest ? "On" : "Off"} · Meet notes: ${updated.settings.meetingNotes ? "On" : "Off"}`,
    status: "updated",
    linkUrl: "/workspace/settings",
  });

  return NextResponse.json({ settings: updated.settings });
}
