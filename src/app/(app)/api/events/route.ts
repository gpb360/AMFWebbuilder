import { NextResponse, type NextRequest } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { findPageBySlug } from "@/lib/db-helpers";
import { AB_COOKIE_NAME } from "@/lib/variant-bucketing";

type EventBody = {
  variantId?: string | null;
  pageSlug?: string;
  kind?: "impression" | "conversion";
  conversionType?: string;
};

export async function POST(req: NextRequest) {
  let body: EventBody;
  try {
    body = (await req.json()) as EventBody;
  } catch {
    return new NextResponse(null, { status: 204 });
  }

  const variantId =
    typeof body.variantId === "string" && body.variantId.length > 0
      ? body.variantId
      : null;
  const pageSlug = typeof body.pageSlug === "string" ? body.pageSlug : null;
  const kind =
    body.kind === "impression" || body.kind === "conversion"
      ? body.kind
      : null;

  if (!pageSlug || !kind) {
    return new NextResponse(null, { status: 204 });
  }

  const bucketKey = req.cookies.get(AB_COOKIE_NAME)?.value ?? "anonymous";
  const payload = await getPayloadClient();

  if (variantId) {
    const variant = await payload.findByID({
      collection: "variants",
      id: variantId,
      depth: 0,
    }).catch(() => null);
    if (!variant) return new NextResponse(null, { status: 204 });

    const variantPageId = typeof variant.page === "string" ? variant.page : (variant.page as any).id;
    const page = await findPageBySlug(pageSlug);
    if (!page || variantPageId !== page.id) {
      return new NextResponse(null, { status: 204 });
    }
  } else {
    const page = await findPageBySlug(pageSlug);
    if (!page) return new NextResponse(null, { status: 204 });

    const liveCount = await payload.count({
      collection: "variants",
      where: {
        page: { equals: page.id },
        weight: { greater_than: 0 },
        publishedAt: { not_equals: null },
      },
    });
    if (liveCount.totalDocs === 0) return new NextResponse(null, { status: 204 });
  }

  try {
    await payload.create({
      collection: "events",
      data: {
        variant: variantId,
        pageSlug,
        kind,
        conversionType:
          typeof body.conversionType === "string"
            ? body.conversionType.slice(0, 40)
            : null,
        bucketKey,
      },
    });
  } catch {
    /* swallow — analytics must never block UX */
  }
  return new NextResponse(null, { status: 204 });
}
