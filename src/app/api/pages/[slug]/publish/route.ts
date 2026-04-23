import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page) return NextResponse.json({ error: "not found" }, { status: 404 });

  const publishedAt = new Date();
  await prisma.page.update({
    where: { slug },
    data: {
      publishedData: page.draftData,
      publishedAt,
    },
  });

  revalidatePath(slug === "home" ? "/" : `/${slug}`);
  return NextResponse.json({ ok: true, publishedAt: publishedAt.toISOString() });
}
