import { NextResponse, type NextRequest } from "next/server";
import {
  importDesignPage,
  type ImportDesignBody,
} from "@/lib/design-importer";
import { getPayloadClient } from "@/lib/payload";

async function requirePayloadUser(req: NextRequest) {
  const payload = await getPayloadClient();
  const headers = new Headers(req.headers);
  const payloadToken = req.cookies.get("payload-token")?.value;
  if (payloadToken && !headers.has("authorization")) {
    headers.set("authorization", `JWT ${payloadToken}`);
  }

  const result = await payload.auth({ headers });
  return result.user;
}

export async function POST(req: NextRequest) {
  const user = await requirePayloadUser(req);
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: ImportDesignBody;
  try {
    body = (await req.json()) as ImportDesignBody;
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const result = await importDesignPage(body);
  return NextResponse.json(result.body, { status: result.status });
}
