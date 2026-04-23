import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { AB_COOKIE_NAME } from "@/lib/variant-bucketing";

type EventBody = {
  variantId?: string | null;
  pageSlug?: string;
  kind?: "impression" | "conversion";
  conversionType?: string;
};

/**
 * Public, unauthenticated event collector. Deliberately minimal:
 *   - no PII captured
 *   - bucketKey is read from the ab_bucket cookie on the request, NOT
 *     from the client body (prevents spoofing across visitors)
 *   - fire-and-forget friendly: the public button handler calls this
 *     with sendBeacon, so we answer 204 fast and do not throw to UA
 */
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

  // Two validation paths:
  //   - variantId present → verify the variant exists + belongs to this slug
  //   - variantId null    → Control conversion; only accept if the page
  //                         actually has at least one live variant, so we
  //                         don't ingest control events for pages that
  //                         aren't running an experiment.
  if (variantId) {
    const variant = await prisma.variant.findUnique({
      where: { id: variantId },
      select: { id: true, pageSlug: true },
    });
    if (!variant || variant.pageSlug !== pageSlug) {
      return new NextResponse(null, { status: 204 });
    }
  } else {
    const liveCount = await prisma.variant.count({
      where: {
        pageSlug,
        weight: { gt: 0 },
        publishedAt: { not: null },
      },
    });
    if (liveCount === 0) return new NextResponse(null, { status: 204 });
  }

  try {
    await prisma.event.create({
      data: {
        variantId,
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
