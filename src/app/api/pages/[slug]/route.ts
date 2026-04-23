import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json({
    slug: page.slug,
    title: page.title,
    draftData: JSON.parse(page.draftData),
    publishedAt: page.publishedAt,
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = (await req.json()) as { draftData?: unknown; title?: string };

  if (body.draftData === undefined && !body.title) {
    return NextResponse.json(
      { error: "draftData or title required" },
      { status: 400 }
    );
  }

  const updated = await prisma.page.update({
    where: { slug },
    data: {
      ...(body.draftData !== undefined
        ? { draftData: JSON.stringify(body.draftData) }
        : {}),
      ...(body.title ? { title: body.title } : {}),
    },
  });

  return NextResponse.json({ ok: true, updatedAt: updated.updatedAt });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  // Protect the seeded home page from accidental deletion — the public
  // `/` route needs something to render.
  if (slug === "home") {
    return NextResponse.json(
      { error: "The home page cannot be deleted. Edit it instead." },
      { status: 400 }
    );
  }

  try {
    await prisma.page.delete({ where: { slug } });
  } catch {
    return NextResponse.json({ error: "page not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
