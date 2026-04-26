import { NextResponse, type NextRequest } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { findPageBySlug } from "@/lib/db-helpers";

type PatchBody = {
  label?: string;
  weight?: number;
  content?: unknown;
  published?: boolean;
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; variantId: string }> }
) {
  const { slug, variantId } = await params;
  const payload = await getPayloadClient();
  const variant = await payload.findByID({
    collection: "variants",
    id: variantId,
    depth: 0,
  }).catch(() => null);
  if (!variant) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  const variantPageId = typeof variant.page === "string" ? variant.page : (variant.page as any).id;
  const page = await findPageBySlug(slug);
  if (!page || variantPageId !== page.id) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: variant.id,
    pageSlug: slug,
    label: variant.label,
    weight: variant.weight,
    publishedAt: variant.publishedAt ?? null,
    content: variant.content ?? null,
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string; variantId: string }> }
) {
  const { slug, variantId } = await params;
  const payload = await getPayloadClient();
  const variant = await payload.findByID({
    collection: "variants",
    id: variantId,
    depth: 0,
  }).catch(() => null);
  if (!variant) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  const variantPageId = typeof variant.page === "string" ? variant.page : (variant.page as any).id;
  const page = await findPageBySlug(slug);
  if (!page || variantPageId !== page.id) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  let body: PatchBody;
  try {
    body = (await req.json()) as PatchBody;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};

  if (typeof body.label === "string" && body.label.trim()) {
    data.label = body.label.trim().slice(0, 80);
  }
  if (typeof body.weight === "number" && Number.isFinite(body.weight)) {
    data.weight = Math.max(0, Math.min(100, Math.round(body.weight)));
  }
  if (body.content !== undefined) {
    data.content = body.content;
  }
  if (typeof body.published === "boolean") {
    data.publishedAt = body.published ? new Date().toISOString() : null;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  }

  const updated = await payload.update({
    collection: "variants",
    id: variantId,
    data,
  });

  return NextResponse.json({
    id: updated.id,
    label: updated.label,
    weight: updated.weight,
    publishedAt: updated.publishedAt ?? null,
    updatedAt: updated.updatedAt,
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; variantId: string }> }
) {
  const { slug, variantId } = await params;
  const payload = await getPayloadClient();
  const variant = await payload.findByID({
    collection: "variants",
    id: variantId,
    depth: 0,
  }).catch(() => null);
  if (!variant) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  const variantPageId = typeof variant.page === "string" ? variant.page : (variant.page as any).id;
  const page = await findPageBySlug(slug);
  if (!page || variantPageId !== page.id) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  await payload.delete({ collection: "variants", id: variantId });
  return NextResponse.json({ ok: true });
}
