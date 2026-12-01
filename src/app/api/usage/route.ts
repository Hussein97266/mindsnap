import { NextResponse } from "next/server";
import {
  attachGuestUsageCookies,
  checkDailyUsage,
} from "@/lib/supabase/usage";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { identity, status } = await checkDailyUsage(request);
  const res = NextResponse.json(status);
  attachGuestUsageCookies(res, identity);
  return res;
}
