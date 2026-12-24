import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getAutoAgentRouterStatus } from "@/lib/ai";
import { getGwsAuthStatus, GWS_FULL_LOGIN_COMMAND } from "@/lib/gws";
import { getStorageMode, readFlowstateData, updateFlowstateData } from "@/lib/store";

export async function GET() {
  await connection();
  const [gwsStatus, store] = await Promise.all([
    getGwsAuthStatus(),
    readFlowstateData(),
  ]);
  const aiRouter = getAutoAgentRouterStatus();

  return NextResponse.json({
    gwsStatus,
    storageMode: getStorageMode(),
    loginCommand: GWS_FULL_LOGIN_COMMAND,
    pausedIntegrations: store.pausedIntegrations,
    aiRouter,
    configuredTokens: {
      gemini: aiRouter.configured.gemini,
      groq: aiRouter.configured.groq,
      openai: aiRouter.configured.openai,
    },
  });
}

export async function POST(request: Request) {
  let body: { id?: string; connected?: boolean };
  try {
    body = (await request.json()) as { id?: string; connected?: boolean };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: "Integration id is required" }, { status: 400 });
  }

  const updated = await updateFlowstateData((current) => {
    const paused = new Set(current.pausedIntegrations);
    if (body.connected) {
      paused.delete(body.id!);
    } else {
      paused.add(body.id!);
    }
    return {
      ...current,
      pausedIntegrations: Array.from(paused),
    };
  });

  const gwsStatus = await getGwsAuthStatus();
  return NextResponse.json({
    gwsStatus,
    pausedIntegrations: updated.pausedIntegrations,
  });
}
