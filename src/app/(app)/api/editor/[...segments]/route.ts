import type { NextRequest } from "next/server";

type RouteContext = {
  params: Promise<{
    segments?: string[];
  }>;
};

async function proxyToInternalEditorEndpoint(
  request: NextRequest,
  context: RouteContext
) {
  const { segments = [] } = await context.params;
  const url = new URL(request.url);
  url.pathname = `/api/puck/${segments.map(encodeURIComponent).join("/")}`;

  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");

  const payloadToken = request.cookies.get("payload-token")?.value;
  if (payloadToken && !headers.has("authorization")) {
    headers.set("authorization", `JWT ${payloadToken}`);
  }

  return fetch(url, {
    body: request.method === "GET" || request.method === "HEAD" ? null : request.body,
    // Required by Node fetch when forwarding a streaming request body.
    duplex: "half",
    headers,
    method: request.method,
    redirect: "manual",
  } as RequestInit & { duplex: "half" });
}

export const GET = proxyToInternalEditorEndpoint;
export const POST = proxyToInternalEditorEndpoint;
export const PATCH = proxyToInternalEditorEndpoint;
export const DELETE = proxyToInternalEditorEndpoint;
