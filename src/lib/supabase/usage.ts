import { createHash, randomBytes } from "node:crypto";
import type { NextResponse } from "next/server";
import {
  getSupabaseAnonServerClient,
  getSupabaseServiceClient,
  isSupabaseServerConfigured,
  verifySupabaseAccessToken,
} from "@/lib/supabase/server";
import type { DailyUsageStatus } from "@/types/mindsnap";

const GUEST_ID_COOKIE = "mindsnap_gid";
const GUEST_QUOTA_COOKIE = "mindsnap_gquota";
const DEFAULT_USER_DAILY_LIMIT = 5;
const DEFAULT_GUEST_DAILY_LIMIT = 2;

const memoryDailyCounts = new Map<string, number>();

export interface UsageIdentity {
  isAuthenticated: boolean;
  userId: string | null;
  email?: string;
  accessToken?: string;
  clientKey: string | null;
  subjectKey: string;
  usageDate: string;
  limit: number;
  guestCookieToSet: string | null;
  guestCookieCount: number;
}

export function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function resolveDailyFreeLimit(isAuthenticated: boolean): number {
  const raw = process.env.DAILY_FREE_LIMIT?.trim();
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN;
  const userLimit =
    Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_USER_DAILY_LIMIT;

  if (isAuthenticated) {
    return userLimit;
  }
  return Math.min(DEFAULT_GUEST_DAILY_LIMIT, userLimit);
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function readGuestCookieFallbackCount(
  cookies: Record<string, string>,
  usageDate: string
): number {
  const raw = cookies[GUEST_QUOTA_COOKIE];
  if (!raw) return 0;
  const [datePart, countPart] = raw.split(":");
  if (datePart !== usageDate) return 0;
  const parsed = Number.parseInt(countPart ?? "0", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function pruneOldMemoryEntries(today: string): void {
  if (memoryDailyCounts.size < 500) return;
  for (const key of memoryDailyCounts.keys()) {
    if (!key.startsWith(`${today}:`)) {
      memoryDailyCounts.delete(key);
    }
  }
}

export async function resolveUsageIdentity(
  request: Request
): Promise<UsageIdentity> {
  const usageDate = getTodayUtcDate();
  const verifiedUser = await verifySupabaseAccessToken(request);

  if (verifiedUser) {
    return {
      isAuthenticated: true,
      userId: verifiedUser.userId,
      email: verifiedUser.email,
      accessToken: verifiedUser.accessToken,
      clientKey: null,
      subjectKey: `user:${verifiedUser.userId}`,
      usageDate,
      limit: resolveDailyFreeLimit(true),
      guestCookieToSet: null,
      guestCookieCount: 0,
    };
  }

  const cookies = parseCookies(request.headers.get("cookie"));
  const existingGid = cookies[GUEST_ID_COOKIE];
  const validExistingGid =
    existingGid && /^[a-f0-9-]{16,64}$/i.test(existingGid)
      ? existingGid
      : null;

  let clientKey = validExistingGid;
  let guestCookieToSet: string | null = null;

  if (!clientKey) {
    const forwardedIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim();
    const userAgent = request.headers.get("user-agent") || "";

    if (forwardedIp) {
      clientKey = createHash("sha256")
        .update(`${forwardedIp}|${userAgent}`)
        .digest("hex")
        .slice(0, 32);
    } else {
      clientKey = randomBytes(16).toString("hex");
    }
    guestCookieToSet = clientKey;
  }

  return {
    isAuthenticated: false,
    userId: null,
    clientKey,
    subjectKey: `guest:${clientKey}`,
    usageDate,
    limit: resolveDailyFreeLimit(false),
    guestCookieToSet,
    guestCookieCount: readGuestCookieFallbackCount(cookies, usageDate),
  };
}

async function readSupabaseUsageCount(
  identity: UsageIdentity
): Promise<number | null> {
  const serviceClient = getSupabaseServiceClient();
  const client =
    serviceClient ??
    (identity.isAuthenticated && identity.accessToken
      ? getSupabaseAnonServerClient(identity.accessToken)
      : null);

  if (!client) return null;

  try {
    const { data, error } = await client
      .from("daily_usage")
      .select("count")
      .eq("subject_key", identity.subjectKey)
      .eq("usage_date", identity.usageDate)
      .maybeSingle();

    if (error) {
      return null;
    }
    return typeof data?.count === "number" ? data.count : 0;
  } catch {
    return null;
  }
}

async function incrementSupabaseUsageCount(
  identity: UsageIdentity
): Promise<number | null> {
  const serviceClient = getSupabaseServiceClient();

  if (serviceClient) {
    try {
      const { data: rpcCount, error: rpcError } = await serviceClient.rpc(
        "increment_daily_usage",
        {
          p_subject_key: identity.subjectKey,
          p_user_id: identity.userId,
          p_client_key: identity.clientKey,
          p_usage_date: identity.usageDate,
        }
      );

      if (!rpcError && typeof rpcCount === "number") {
        return rpcCount;
      }

      // Direct table fallback if RPC isn't created yet
      const current = (await readSupabaseUsageCount(identity)) ?? 0;
      const nextCount = current + 1;
      const { error: upsertError } = await serviceClient
        .from("daily_usage")
        .upsert(
          {
            subject_key: identity.subjectKey,
            user_id: identity.userId,
            client_key: identity.clientKey,
            usage_date: identity.usageDate,
            count: nextCount,
          },
          { onConflict: "subject_key,usage_date" }
        );

      return upsertError ? null : nextCount;
    } catch {
      return null;
    }
  }

  // Safe fallback when SUPABASE_SERVICE_ROLE_KEY is unavailable:
  // authenticated users can increment their own daily_usage row under RLS.
  if (identity.isAuthenticated && identity.accessToken && identity.userId) {
    const userClient = getSupabaseAnonServerClient(identity.accessToken);
    if (!userClient) return null;

    try {
      const current = (await readSupabaseUsageCount(identity)) ?? 0;
      const nextCount = current + 1;
      const { error } = await userClient.from("daily_usage").upsert(
        {
          subject_key: identity.subjectKey,
          user_id: identity.userId,
          client_key: null,
          usage_date: identity.usageDate,
          count: nextCount,
        },
        { onConflict: "subject_key,usage_date" }
      );
      return error ? null : nextCount;
    } catch {
      return null;
    }
  }

  return null;
}

export async function checkDailyUsage(request: Request): Promise<{
  allowed: boolean;
  identity: UsageIdentity;
  status: DailyUsageStatus;
}> {
  const identity = await resolveUsageIdentity(request);
  const memKey = `${identity.usageDate}:${identity.subjectKey}`;

  const dbCount = await readSupabaseUsageCount(identity);
  const memCount = memoryDailyCounts.get(memKey) ?? 0;

  const used =
    dbCount !== null
      ? Math.max(dbCount, memCount)
      : Math.max(memCount, identity.guestCookieCount);

  const remaining = Math.max(0, identity.limit - used);

  return {
    allowed: used < identity.limit,
    identity,
    status: {
      used,
      limit: identity.limit,
      remaining,
      isAuthenticated: identity.isAuthenticated,
      usageDate: identity.usageDate,
      supabaseConfigured: isSupabaseServerConfigured(),
    },
  };
}

export async function recordDailyUsage(
  identity: UsageIdentity
): Promise<DailyUsageStatus> {
  pruneOldMemoryEntries(identity.usageDate);
  const memKey = `${identity.usageDate}:${identity.subjectKey}`;

  const dbNext = await incrementSupabaseUsageCount(identity);
  const memPrev = Math.max(
    memoryDailyCounts.get(memKey) ?? 0,
    identity.guestCookieCount
  );
  const nextUsed = dbNext !== null ? Math.max(dbNext, memPrev + 1) : memPrev + 1;

  memoryDailyCounts.set(memKey, nextUsed);

  return {
    used: nextUsed,
    limit: identity.limit,
    remaining: Math.max(0, identity.limit - nextUsed),
    isAuthenticated: identity.isAuthenticated,
    usageDate: identity.usageDate,
    supabaseConfigured: isSupabaseServerConfigured(),
  };
}

export function attachGuestUsageCookies(
  response: NextResponse,
  identity: UsageIdentity,
  usedCount?: number
): void {
  if (identity.isAuthenticated) return;

  if (identity.guestCookieToSet) {
    response.cookies.set(GUEST_ID_COOKIE, identity.guestCookieToSet, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }

  if (typeof usedCount === "number") {
    response.cookies.set(
      GUEST_QUOTA_COOKIE,
      `${identity.usageDate}:${usedCount}`,
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 2,
      }
    );
  }
}
