import { NextResponse, type NextRequest } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { findPageBySlug, getEventStatsByVariants } from "@/lib/db-helpers";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const page = await findPageBySlug(slug);
  if (!page) {
    return NextResponse.json({ error: "page not found" }, { status: 404 });
  }

  const payload = await getPayloadClient();
  const variantsResult = await payload.find({
    collection: "variants",
    where: { page: { equals: page.id } },
    sort: "createdAt",
    depth: 0,
    limit: 100,
  });
  const pageVariants = variantsResult.docs;

  const variantIds = pageVariants.map((v: any) => v.id);
  const stats = await getEventStatsByVariants(variantIds);

  return NextResponse.json({
    slug: page.slug,
    title: page.title,
    pagePublishedAt: page.publishedAt ?? null,
    variants: pageVariants.map((v: any) => ({
      id: v.id,
      label: v.label,
      weight: v.weight,
      publishedAt: v.publishedAt ?? null,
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

  const page = await findPageBySlug(slug);
  if (!page) {
    return NextResponse.json({ error: "page not found" }, { status: 404 });
  }

  let body: { label?: string } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    /* body optional */
  }

  const payload = await getPayloadClient();
  const existing = await payload.count({
    collection: "variants",
    where: { page: { equals: page.id } },
  });
  const autoLabel = String.fromCharCode(66 + existing.totalDocs);
  const label = body.label?.trim() || `Variant ${autoLabel}`;

  const created = await payload.create({
    collection: "variants",
    data: {
      page: page.id,
      label,
      content: page.draftData,
      weight: 50,
      publishedAt: null,
    },
  });

  return NextResponse.json({ id: created.id, label: created.label }, { status: 201 });
}
