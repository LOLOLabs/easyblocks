import { NextResponse } from "next/server";
import type { SerializedSiteState } from "@/easyblocks/siteSeeds";
import {
  readServerSiteState,
  writeServerSiteState,
} from "@/easyblocks/siteStore";

export const dynamic = "force-dynamic";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function GET() {
  const state = await readServerSiteState();
  return NextResponse.json(state, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

async function handleSave(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (!isPlainObject(body)) {
    return NextResponse.json(
      { ok: false, error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const arrayFields = ["documents", "pages", "layouts", "redirects"] as const;
  for (const field of arrayFields) {
    if (body[field] !== undefined && !Array.isArray(body[field])) {
      return NextResponse.json(
        { ok: false, error: `Field "${field}" must be an array.` },
        { status: 400 }
      );
    }
  }

  if (body.siteSettings !== undefined && !isPlainObject(body.siteSettings)) {
    return NextResponse.json(
      { ok: false, error: 'Field "siteSettings" must be an object.' },
      { status: 400 }
    );
  }

  const current = await readServerSiteState();
  const nextState: SerializedSiteState = {
    documents:
      (body.documents as SerializedSiteState["documents"] | undefined) ??
      current.documents,
    pages:
      (body.pages as SerializedSiteState["pages"] | undefined) ?? current.pages,
    layouts:
      (body.layouts as SerializedSiteState["layouts"] | undefined) ??
      current.layouts,
    redirects:
      (body.redirects as SerializedSiteState["redirects"] | undefined) ??
      current.redirects,
    siteSettings:
      (body.siteSettings as SerializedSiteState["siteSettings"] | undefined) ??
      current.siteSettings,
  };

  await writeServerSiteState(nextState);

  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  return handleSave(request);
}

export async function PUT(request: Request) {
  return handleSave(request);
}
