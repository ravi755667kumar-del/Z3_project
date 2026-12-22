import { NextResponse } from "next/server";
import { connection } from "next/server";
import {
  appendToGoogleDoc,
  createGoogleDoc,
  getGwsAuthStatus,
  GWS_FULL_LOGIN_COMMAND,
  GwsError,
  listGoogleDocs,
} from "@/lib/gws";
import {
  DocRecord,
  readFlowstateData,
  recordActivityHistory,
  updateFlowstateData,
} from "@/lib/store";

function formatModifiedTime(iso?: string): string {
  if (!iso) return "Google Docs";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export async function GET() {
  await connection();
  const [docsRes, store] = await Promise.all([
    listGoogleDocs(12),
    readFlowstateData(),
  ]);

  const remoteDocs: DocRecord[] = docsRes.docs.map((doc) => ({
    id: doc.id,
    name: doc.name,
    folder: "Google Docs",
    updated: formatModifiedTime(doc.modifiedTime),
    summary: "Live Google Docs document synced via gws CLI.",
    webViewLink: doc.webViewLink,
    syncState: "gws-synced",
  }));

  const docs =
    remoteDocs.length > 0
      ? [...remoteDocs, ...store.docs.filter((d) => d.syncState === "local-only")]
      : store.docs;

  return NextResponse.json({
    docs,
    gwsStatus: docsRes.status,
    scopeError: docsRes.error || null,
    loginCommand: GWS_FULL_LOGIN_COMMAND,
  });
}

interface DocsPostBody {
  action?: "create" | "append";
  title?: string;
  content?: string;
  documentId?: string;
  text?: string;
}

export async function POST(request: Request) {
  let body: DocsPostBody;
  try {
    body = (await request.json()) as DocsPostBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const gwsStatus = await getGwsAuthStatus();
  if (!gwsStatus.installed || !gwsStatus.authenticated) {
    return NextResponse.json(
      {
        error: gwsStatus.message,
        loginCommand: GWS_FULL_LOGIN_COMMAND,
        gwsStatus,
      },
      { status: 422 }
    );
  }

  if (body.action === "append") {
    if (!body.documentId?.trim() || !body.text?.trim()) {
      return NextResponse.json(
        { error: "documentId and text are required to append." },
        { status: 400 }
      );
    }

    try {
      await appendToGoogleDoc({
        documentId: body.documentId.trim(),
        text: body.text.trim(),
      });
      await recordActivityHistory({
        service: "docs",
        action: "Google Doc Updated",
        title: `Doc ${body.documentId.trim()}`,
        detail: body.text.trim().slice(0, 160),
        status: "updated",
        linkUrl: `https://docs.google.com/document/d/${body.documentId.trim()}/edit`,
      });
      return NextResponse.json({ ok: true, gwsStatus });
    } catch (err) {
      const msg =
        err instanceof GwsError
          ? err.message
          : "Could not append text to Google Doc via gws CLI.";
      return NextResponse.json(
        {
          error: `${msg} Ensure Google Docs API is enabled and run: ${GWS_FULL_LOGIN_COMMAND}`,
          loginCommand: GWS_FULL_LOGIN_COMMAND,
          gwsStatus,
        },
        { status: 422 }
      );
    }
  }

  const title = body.title?.trim();
  if (!title) {
    return NextResponse.json(
      { error: "Document title is required." },
      { status: 400 }
    );
  }

  try {
    const created = await createGoogleDoc({
      title,
      content: body.content,
    });

    const record: DocRecord = {
      id: created.id,
      name: created.name,
      folder: "Google Docs",
      updated: "Just now",
      summary: created.content
        ? created.content.slice(0, 140)
        : "Created in Google Docs via gws CLI.",
      webViewLink: created.webViewLink,
      syncState: "gws-synced",
    };

    await updateFlowstateData((current) => ({
      ...current,
      docs: [record, ...current.docs],
    }));

    await recordActivityHistory({
      service: "docs",
      action: "Google Doc Created",
      title: record.name,
      detail: record.summary,
      status: "created",
      linkUrl: record.webViewLink,
      metadata: { documentId: record.id },
    });

    return NextResponse.json({ doc: record, gwsStatus });
  } catch (err) {
    const msg =
      err instanceof GwsError
        ? err.message
        : "Could not create Google Doc via gws CLI.";
    return NextResponse.json(
      {
        error: `${msg} Ensure Google Docs API is enabled and run: ${GWS_FULL_LOGIN_COMMAND}`,
        loginCommand: GWS_FULL_LOGIN_COMMAND,
        gwsStatus,
      },
      { status: 422 }
    );
  }
}
