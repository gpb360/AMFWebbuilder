import { NextResponse, type NextRequest } from "next/server";
import { verifySession, SESSION_COOKIE_NAME } from "@/lib/session";

const PUBLIC_PATHS = new Set(["/studio/signin", "/api/auth/signin"]);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    // Fail closed: if the admin forgot to configure AUTH_SECRET, deny the
    // private surface rather than silently letting traffic through.
    return NextResponse.json(
      { error: "AUTH_SECRET not configured" },
      { status: 500 }
    );
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const ok = await verifySession(secret, token);
  if (ok) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const signin = new URL("/studio/signin", req.url);
  signin.searchParams.set("next", pathname + req.nextUrl.search);
  return NextResponse.redirect(signin);
}

export const config = {
  matcher: [
    "/studio/:path*",
    "/api/pages/:path*",
    "/api/upload",
    "/api/auth/signout",
  ],
};
