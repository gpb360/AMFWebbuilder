import { NextResponse, type NextRequest } from "next/server";
import { importDesignPage } from "@/lib/design-importer";

export async function POST(req: NextRequest) {
  let body: { slug?: string; title?: string; figmaUrl?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const result = await importDesignPage({
    ...body,
    sourceType: "figma-url",
  });

  return NextResponse.json(result.body, { status: result.status });
}
