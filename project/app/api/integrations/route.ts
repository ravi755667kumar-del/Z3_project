import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getGwsAuthStatus } from "@/lib/gws";
import { readFlowstateData, updateFlowstateData } from "@/lib/store";

export async function GET() {
  await connection();
  const [gwsStatus, store] = await Promise.all([
    getGwsAuthStatus(),
    readFlowstateData(),
  ]);

  return NextResponse.json({
    gwsStatus,
    pausedIntegrations: store.pausedIntegrations,
    configuredTokens: {
      github: Boolean(process.env.GITHUB_TOKEN?.trim()),
      slack: Boolean(process.env.SLACK_BOT_TOKEN?.trim()),
      shopify: Boolean(process.env.SHOPIFY_ACCESS_TOKEN?.trim()),
      zendesk: Boolean(process.env.ZENDESK_API_TOKEN?.trim()),
      gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
      openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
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
