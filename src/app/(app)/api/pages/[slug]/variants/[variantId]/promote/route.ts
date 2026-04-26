import { NextResponse, type NextRequest } from "next/server";
import { promoteVariantToPage } from "@/lib/db-helpers";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string; variantId: string }> }
) {
  const { slug, variantId } = await params;

  try {
    await promoteVariantToPage(slug, variantId);
  } catch {
    return NextResponse.json({ error: "variant not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
