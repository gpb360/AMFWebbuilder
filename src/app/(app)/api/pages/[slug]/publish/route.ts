import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getPayloadClient } from "@/lib/payload";
import { findPageBySlug } from "@/lib/db-helpers";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const page = await findPageBySlug(slug);
  if (!page) return NextResponse.json({ error: "not found" }, { status: 404 });

  const publishedAt = new Date().toISOString();
  const payload = await getPayloadClient();
  await payload.update({
    collection: "pages",
    id: page.id,
    data: {
      publishedData: page.draftData,
      puckData: page.draftData,
      publishedAt,
      _status: "published",
    },
    draft: false,
  });

  revalidatePath(slug === "home" ? "/" : `/${slug}`);
  return NextResponse.json({ ok: true, publishedAt });
}
