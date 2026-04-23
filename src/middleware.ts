import { NextResponse, type NextRequest } from "next/server";
import { verifySession, SESSION_COOKIE_NAME } from "@/lib/session";
import {
  AB_COOKIE_NAME,
  AB_COOKIE_TTL_SECONDS,
  newBucketKey,
} from "@/lib/variant-bucketing";

const PUBLIC_PATHS = new Set(["/studio/signin", "/api/auth/signin"]);

/**
 * Returns true if the path belongs to the authenticated studio surface
 * (editor pages + page/upload/signout APIs). False for public pages + the
 * sign-in/sign-out entry points we whitelisted above.
 */
function isAuthGated(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return false;
  if (pathname.startsWith("/studio/")) return true;
  if (pathname.startsWith("/api/pages")) return true;
  if (pathname === "/api/upload") return true;
  if (pathname === "/api/auth/signout") return true;
  return false;
}

/** Ensure every public-page visitor has a stable `ab_bucket` cookie. */
function ensureAbBucketCookie(
  req: NextRequest,
  res: NextResponse
): NextResponse {
  if (req.cookies.has(AB_COOKIE_NAME)) return res;
  res.cookies.set(AB_COOKIE_NAME, newBucketKey(), {
    maxAge: AB_COOKIE_TTL_SECONDS,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return res;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // --- Auth gate (studio + studio APIs) ---
  if (isAuthGated(pathname)) {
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

  // --- Public pages + public APIs ---
  // Only real page navigations (HTML responses) need the cookie. Skip
  // prefetches, _next internals, and static assets.
  const res = NextResponse.next();
  const isPublicPage =
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/_next/") &&
    pathname !== "/favicon.ico" &&
    !pathname.includes(".");
  if (isPublicPage) return ensureAbBucketCookie(req, res);
  return res;
}

export const config = {
  matcher: [
    // Auth-gated surface
    "/studio/:path*",
    "/api/pages/:path*",
    "/api/upload",
    "/api/auth/signout",
    // Public pages — we need these to run so we can set the ab_bucket
    // cookie. Excluded: _next internals, static assets, existing API
    // routes (they have their own handlers or are matched above).
    "/((?!_next/static|_next/image|favicon\\.ico|api).*)",
  ],
};
