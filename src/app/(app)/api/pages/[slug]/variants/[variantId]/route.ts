import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

type PatchBody = {
  label?: string;
  weight?: number;
  content?: unknown;
  published?: boolean;
};

/**
 * GET    /api/pages/[slug]/variants/[variantId]   — fetch (for editor)
 * PATCH  /api/pages/[slug]/variants/[variantId]   — update label/weight/content/published
 * DELETE /api/pages/[slug]/variants/[variantId]   — remove
 */

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; variantId: string }> }
) {
  const { slug, variantId } = await params;
  const variant = await prisma.variant.findUnique({ where: { id: variantId } });
  if (!variant || variant.pageSlug !== slug) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  let parsedContent: unknown;
  try {
    parsedContent = JSON.parse(variant.content);
  } catch {
    parsedContent = null;
  }

  return NextResponse.json({
    id: variant.id,
    pageSlug: variant.pageSlug,
    label: variant.label,
    weight: variant.weight,
    publishedAt: variant.publishedAt,
    content: parsedContent,
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string; variantId: string }> }
) {
  const { slug, variantId } = await params;
  const variant = await prisma.variant.findUnique({ where: { id: variantId } });
  if (!variant || variant.pageSlug !== slug) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  let body: PatchBody;
  try {
    body = (await req.json()) as PatchBody;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const data: {
    label?: string;
    weight?: number;
    content?: string;
    publishedAt?: Date | null;
  } = {};

  if (typeof body.label === "string" && body.label.trim()) {
    data.label = body.label.trim().slice(0, 80);
  }
  if (typeof body.weight === "number" && Number.isFinite(body.weight)) {
    data.weight = Math.max(0, Math.min(100, Math.round(body.weight)));
  }
  if (body.content !== undefined) {
    data.content = JSON.stringify(body.content);
  }
  if (typeof body.published === "boolean") {
    data.publishedAt = body.published ? new Date() : null;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  }

  const updated = await prisma.variant.update({
    where: { id: variantId },
    data,
  });

  return NextResponse.json({
    id: updated.id,
    label: updated.label,
    weight: updated.weight,
    publishedAt: updated.publishedAt,
    updatedAt: updated.updatedAt,
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; variantId: string }> }
) {
  const { slug, variantId } = await params;
  const variant = await prisma.variant.findUnique({ where: { id: variantId } });
  if (!variant || variant.pageSlug !== slug) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  await prisma.variant.delete({ where: { id: variantId } });
  return NextResponse.json({ ok: true });
}
