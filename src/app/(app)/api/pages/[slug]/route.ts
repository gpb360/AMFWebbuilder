import { NextResponse, type NextRequest } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { findPageBySlug } from "@/lib/db-helpers";
import type { PageSeo } from "@/lib/seo-types";

type PuckDataRootProps = {
  seoTitle?: unknown;
  seoDescription?: unknown;
  seoOgImage?: unknown;
  seoCanonical?: unknown;
  seoNoindex?: unknown;
};

type PuckDataEnvelope = {
  root?: { props?: PuckDataRootProps };
  content?: unknown;
};

function extractSeoFromPuckData(data: unknown): PageSeo | null {
  if (!data || typeof data !== "object") return null;
  const envelope = data as PuckDataEnvelope;
  const props = envelope.root?.props;
  if (!props || typeof props !== "object") return null;

  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  const bool = (v: unknown) => (typeof v === "boolean" ? v : undefined);

  const seo: PageSeo = {
    title: str(props.seoTitle),
    description: str(props.seoDescription),
    ogImage: str(props.seoOgImage),
    canonicalUrl: str(props.seoCanonical),
    noindex: bool(props.seoNoindex),
  };

  const hasData = Object.values(seo).some(
    (v) => v !== undefined && v !== "" && v !== false
  );
  return hasData ? seo : null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const page = await findPageBySlug(slug);
  if (!page) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json({
    id: page.id,
    slug: page.slug,
    title: page.title,
    draftData: page.draftData ?? page.puckData,
    puckData: page.puckData ?? page.draftData,
    seo: page.seo ?? null,
    publishedAt: page.publishedAt ?? null,
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const page = await findPageBySlug(slug);
  if (!page) return NextResponse.json({ error: "not found" }, { status: 404 });

  const body = (await req.json()) as { draftData?: unknown; title?: string };

  if (body.draftData === undefined && !body.title) {
    return NextResponse.json(
      { error: "draftData or title required" },
      { status: 400 }
    );
  }

  const extractedSeo =
    body.draftData !== undefined ? extractSeoFromPuckData(body.draftData) : null;

  const payload = await getPayloadClient();
  const updated = await payload.update({
    collection: "pages",
    id: page.id,
    data: {
      ...(body.draftData !== undefined
        ? {
            draftData: body.draftData,
            puckData: body.draftData,
            seo: extractedSeo ?? null,
          }
        : {}),
      ...(body.title ? { title: body.title } : {}),
    },
  });

  return NextResponse.json({ ok: true, updatedAt: updated.updatedAt });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  if (slug === "home") {
    return NextResponse.json(
      { error: "The home page cannot be deleted. Edit it instead." },
      { status: 400 }
    );
  }

  const page = await findPageBySlug(slug);
  if (!page) return NextResponse.json({ error: "page not found" }, { status: 404 });

  const payload = await getPayloadClient();
  await payload.delete({ collection: "pages", id: page.id });
  return NextResponse.json({ ok: true });
}
