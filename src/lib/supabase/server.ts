import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function isSupabaseServerConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

/**
 * Returns a Supabase client authenticated with SUPABASE_SERVICE_ROLE_KEY
 * when available (bypasses RLS for server-side quota enforcement).
 */
export function getSupabaseServiceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Returns an anon Supabase server client, optionally scoped to an authenticated
 * user's JWT so RLS policies evaluate against auth.uid().
 */
export function getSupabaseAnonServerClient(
  accessToken?: string
): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    ...(accessToken
      ? {
          global: {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        }
      : {}),
  });
}

export function getSupabaseServerClient(): SupabaseClient | null {
  return getSupabaseServiceClient() ?? getSupabaseAnonServerClient();
}

export interface VerifiedSupabaseUser {
  userId: string;
  email?: string;
  accessToken: string;
}

export async function verifySupabaseAccessToken(
  request: Request
): Promise<VerifiedSupabaseUser | null> {
  const authHeader = request.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const accessToken = match?.[1]?.trim();
  if (!accessToken) return null;

  const client = getSupabaseServiceClient() ?? getSupabaseAnonServerClient();
  if (!client) return null;

  try {
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user) return null;
    return {
      userId: data.user.id,
      email: data.user.email ?? undefined,
      accessToken,
    };
  } catch {
    return null;
  }
}
