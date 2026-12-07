import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabasePublicConfig } from "@/lib/env";
import type { Database } from "@/types/database";

type SessionResult = {
  response: NextResponse;
  user: User | null;
};

/**
 * Refreshes the Supabase auth cookie on each request. Called from `src/proxy.ts`
 * (the Next.js 16 replacement for middleware).
 */
export async function updateSession(
  request: NextRequest,
): Promise<SessionResult> {
  const config = getSupabasePublicConfig();
  let response = NextResponse.next({ request });

  if (!config) {
    return { response, user: null };
  }

  const supabase = createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });

        Object.entries(headers).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
      },
    },
  });

  // getUser() validates the token with Supabase Auth. Do not replace this with
  // getSession(), which only reads the cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response, user };
}
