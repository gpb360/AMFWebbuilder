import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

/**
 * GET  /api/pages/[slug]/variants       — list variants + aggregated stats
 * POST /api/pages/[slug]/variants       — create a variant (seeds from draft)
 */

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const page = await prisma.page.findUnique({
    where: { slug },
    include: {
      variants: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!page) {
    return NextResponse.json({ error: "page not found" }, { status: 404 });
  }

  // Aggregate events per variant in one query each. Small tables on
  // SQLite — fine for demo scale.
  const variantIds = page.variants.map((v) => v.id);
  const grouped = await prisma.event.groupBy({
    by: ["variantId", "kind"],
    where: { variantId: { in: variantIds } },
    _count: { _all: true },
  });

  const stats: Record<string, { impressions: number; conversions: number }> = {};
  for (const v of variantIds) stats[v] = { impressions: 0, conversions: 0 };
  for (const row of grouped) {
    if (!row.variantId || !stats[row.variantId]) continue;
    if (row.kind === "impression") stats[row.variantId].impressions = row._count._all;
    else if (row.kind === "conversion") stats[row.variantId].conversions = row._count._all;
  }

  return NextResponse.json({
    slug: page.slug,
    title: page.title,
    pagePublishedAt: page.publishedAt,
    variants: page.variants.map((v) => ({
      id: v.id,
      label: v.label,
      weight: v.weight,
      publishedAt: v.publishedAt,
      createdAt: v.createdAt,
      updatedAt: v.updatedAt,
      impressions: stats[v.id].impressions,
      conversions: stats[v.id].conversions,
    })),
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page) {
    return NextResponse.json({ error: "page not found" }, { status: 404 });
  }

  let body: { label?: string } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    /* body optional */
  }

  const existing = await prisma.variant.count({ where: { pageSlug: slug } });
  // Auto-label: first variant is "B" (the page itself acts as control "A"),
  // subsequent are C, D, ...
  const autoLabel = String.fromCharCode(66 + existing); // 66 = "B"
  const label = body.label?.trim() || `Variant ${autoLabel}`;

  // Seed from the current draft so designers can iterate from whatever
  // they were just editing. They can then edit the variant separately.
  const created = await prisma.variant.create({
    data: {
      pageSlug: slug,
      label,
      content: page.draftData,
      weight: 50,
      // Variants are created as drafts — designer explicitly publishes
      // them (sets publishedAt) to start serving traffic.
      publishedAt: null,
    },
  });

  return NextResponse.json({ id: created.id, label: created.label }, { status: 201 });
}
