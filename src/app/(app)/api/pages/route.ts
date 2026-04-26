import { NextResponse, type NextRequest } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { findPageBySlug } from "@/lib/db-helpers";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;

const BLANK_DATA = {
  root: { props: {} },
  content: [
    {
      type: "Heading",
      props: {
        id: "Heading-seed",
        text: "New page",
        level: 1,
        size: 0,
        weight: "",
        align: "left",
        appearance: {
          bg: "",
          bgImage: "",
          fg: "",
          accent: "",
          paddingY: 96,
          headingFont: "",
          headingSize: 0,
          radius: 0,
        },
      },
    },
    {
      type: "Paragraph",
      props: {
        id: "Paragraph-seed",
        text: "Start writing. Drag more blocks in from the left.",
        size: "md",
        align: "left",
        appearance: {
          bg: "",
          bgImage: "",
          fg: "",
          accent: "",
          paddingY: 32,
          headingFont: "",
          headingSize: 0,
          radius: 0,
        },
      },
    },
  ],
};

export async function GET() {
  const payload = await getPayloadClient();
  const result = await payload.find({
    collection: "pages",
    sort: "-updatedAt",
  });
  const pages = result.docs.map((p: any) => ({
    slug: p.slug,
    title: p.title,
    publishedAt: p.publishedAt ?? null,
    updatedAt: p.updatedAt,
  }));
  return NextResponse.json({ pages });
}

export async function POST(req: NextRequest) {
  let body: { slug?: string; title?: string };
  try {
    body = (await req.json()) as { slug?: string; title?: string };
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const slug = (body.slug ?? "").trim().toLowerCase();
  const title = (body.title ?? "").trim();

  if (!slug) return NextResponse.json({ error: "slug is required" }, { status: 400 });
  if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 });
  if (!SLUG_PATTERN.test(slug)) {
    return NextResponse.json(
      { error: "slug must be lowercase letters, numbers, and hyphens only (e.g. about, sell-my-car, buy/toronto)" },
      { status: 400 }
    );
  }

  const existing = await findPageBySlug(slug);
  if (existing) {
    return NextResponse.json(
      { error: `A page at /${slug} already exists.` },
      { status: 409 }
    );
  }

  const payload = await getPayloadClient();
  const page = await payload.create({
    collection: "pages",
    data: {
      slug,
      title,
      draftData: BLANK_DATA,
      puckData: BLANK_DATA,
      editorVersion: "puck",
      pageLayout: "default",
      isHomepage: slug === "home",
      publishedData: null,
      publishedAt: null,
    },
    draft: true,
  });

  return NextResponse.json(
    {
      slug: page.slug,
      title: page.title,
      updatedAt: page.updatedAt,
    },
    { status: 201 }
  );
}
