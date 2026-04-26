import { NextResponse, type NextRequest } from "next/server";
import {
  importDesignPage,
  type ImportDesignBody,
} from "@/lib/design-importer";

export async function POST(req: NextRequest) {
  let body: ImportDesignBody;
  try {
    body = (await req.json()) as ImportDesignBody;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const result = await importDesignPage(body);
  return NextResponse.json(result.body, { status: result.status });
}
