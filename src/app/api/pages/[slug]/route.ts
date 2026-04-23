import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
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

/**
 * Mirror Puck root.props (SEO fields) into Page.seo so analyze/lint routes
 * don't need to parse the Puck data envelope. Returns null if no SEO fields
 * are present, so we leave the column alone on shape-only edits.
 */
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

  // Only persist if at least one field carries real data — otherwise the
  // first save of a blank page would overwrite null with an empty object.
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
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json({
    slug: page.slug,
    title: page.title,
    draftData: JSON.parse(page.draftData),
    seo: page.seo ? (JSON.parse(page.seo) as PageSeo) : null,
    publishedAt: page.publishedAt,
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = (await req.json()) as { draftData?: unknown; title?: string };

  if (body.draftData === undefined && !body.title) {
    return NextResponse.json(
      { error: "draftData or title required" },
      { status: 400 }
    );
  }

  const extractedSeo =
    body.draftData !== undefined ? extractSeoFromPuckData(body.draftData) : null;

  const updated = await prisma.page.update({
    where: { slug },
    data: {
      ...(body.draftData !== undefined
        ? {
            draftData: JSON.stringify(body.draftData),
            // Mirror root.props SEO fields into the dedicated column.
            // extractSeoFromPuckData returns null when all fields are empty —
            // in that case we explicitly null the column out so the editor
            // can "clear" SEO by blanking the fields and saving.
            seo: extractedSeo ? JSON.stringify(extractedSeo) : null,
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

  // Protect the seeded home page from accidental deletion — the public
  // `/` route needs something to render.
  if (slug === "home") {
    return NextResponse.json(
      { error: "The home page cannot be deleted. Edit it instead." },
      { status: 400 }
    );
  }

  try {
    await prisma.page.delete({ where: { slug } });
  } catch {
    return NextResponse.json({ error: "page not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
