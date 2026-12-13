import { NextResponse, type NextRequest } from "next/server";

import { getSupabasePublicConfig, isDemoMode } from "@/lib/env";
import { updateSession } from "@/lib/supabase/proxy";
import { DASHBOARD_MODULE_KEYS, DASHBOARD_ROLES, DASHBOARD_ROUTE_SEGMENTS } from "@/types/domain";

const PUBLIC_PATHS = ["/sign-in", "/auth", "/access-pending", "/forgot-password", "/reset-password"];

function isPublicPath(pathname: string) {
  // The marketing landing page is public even when real auth is enforced.
  if (pathname === "/") {
    return true;
  }

  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function isDashboardRole(value: string) {
  return (DASHBOARD_ROLES as readonly string[]).includes(value);
}

function isDashboardModule(value: string) {
  return (
    (DASHBOARD_MODULE_KEYS as readonly string[]).includes(value) ||
    (DASHBOARD_ROUTE_SEGMENTS as readonly string[]).includes(value)
  );
}

/**
 * Unknown role/module combinations must be rejected before the streaming shell
 * starts, otherwise the response is a soft 404 with a 200 status.
 */
function rewriteNotFound(request: NextRequest) {
  return NextResponse.rewrite(new URL("/not-found", request.url), {
    status: 404,
  });
}

/**
 * Next.js 16 Proxy (formerly middleware).
 *
 * Responsibilities:
 *  1. Reject unknown dashboard role/module pairs before streaming begins.
 *  2. Refresh the Supabase session cookie on every request.
 *  3. Redirect anonymous visitors away from protected routes.
 *
 * Role authorisation is enforced again in the route guards and by RLS. The
 * proxy only answers "is there a session?", which keeps it fast and avoids a
 * database round-trip on every asset request.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    const segments = pathname.split("/").filter(Boolean);

    if (segments.length >= 3) {
      const [, role, moduleKey] = segments;

      if (!isDashboardRole(role) || !isDashboardModule(moduleKey)) {
        return rewriteNotFound(request);
      }
    }

    if (segments.length === 2 && !isDashboardRole(segments[1])) {
      return rewriteNotFound(request);
    }
  }

  const supabaseConfigured = Boolean(getSupabasePublicConfig());

  // Preview mode with no database: nothing to protect and nothing to refresh.
  if (!supabaseConfigured && isDemoMode) {
    return NextResponse.next();
  }

  const { response, user } = await updateSession(request);

  if (isPublicPath(pathname)) {
    return response;
  }

  if (isDemoMode) {
    return response;
  }

  if (!user) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/sign-in";
    signInUrl.search = "";
    signInUrl.searchParams.set("next", `${pathname}${search}`);

    return NextResponse.redirect(signInUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
