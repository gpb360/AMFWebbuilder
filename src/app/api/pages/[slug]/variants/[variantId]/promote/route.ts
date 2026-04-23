import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

/**
 * POST /api/pages/[slug]/variants/[variantId]/promote
 *
 * Copies the variant's content into the parent page's publishedData
 * (making it the new permanent version), then deletes ALL variants on
 * the page. Atomic ends-the-experiment operation.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; variantId: string }> }
) {
  const { slug, variantId } = await params;

  const variant = await prisma.variant.findUnique({ where: { id: variantId } });
  if (!variant || variant.pageSlug !== slug) {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.page.update({
      where: { slug },
      data: {
        publishedData: variant.content,
        // Mirror into draftData too so opening the editor shows the winning
        // content, not whatever was in the pre-experiment draft.
        draftData: variant.content,
        publishedAt: new Date(),
      },
    }),
    // Delete all variants for this page — experiment is done.
    prisma.variant.deleteMany({ where: { pageSlug: slug } }),
  ]);

  return NextResponse.json({ ok: true });
}
