import { NextResponse, type NextRequest } from "next/server";

import { isDemoMode } from "@/lib/env";
import { updateSession } from "@/lib/supabase/proxy";
import { DASHBOARD_MODULE_KEYS, DASHBOARD_ROLES } from "@/types/domain";

const PUBLIC_PATHS = ["/sign-in", "/auth"];

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function isDashboardRole(value: string) {
  return (DASHBOARD_ROLES as readonly string[]).includes(value);
}

function isDashboardModule(value: string) {
  return (DASHBOARD_MODULE_KEYS as readonly string[]).includes(value);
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
 * Next.js 16 Proxy (formerly middleware). Preview mode intentionally leaves
 * the UI open; production deployments must set NEXT_PUBLIC_DEMO_MODE=false so
 * every application route requires an authenticated Supabase session.
 */
export async function proxy(request: NextRequest) {
  if (isPublicPath(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  const segments = request.nextUrl.pathname.split("/").filter(Boolean);

  if (segments[0] === "dashboard" && segments.length >= 3) {
    const [, role, moduleKey] = segments;

    if (!isDashboardRole(role) || !isDashboardModule(moduleKey)) {
      return rewriteNotFound(request);
    }
  }

  if (isDemoMode) {
    return NextResponse.next();
  }

  const { response, user } = await updateSession(request);

  if (!user) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/sign-in";
    signInUrl.search = "";
    signInUrl.searchParams.set(
      "next",
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );

    return NextResponse.redirect(signInUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
