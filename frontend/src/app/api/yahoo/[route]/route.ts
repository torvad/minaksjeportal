import { NextRequest, NextResponse } from "next/server";
import { callYahoo } from "@/lib/yahoo";
import { resolveYahooRoute, SLOW_ROUTES } from "@/lib/yahooRoutes";

export const runtime = "nodejs";
export const maxDuration = 60;

// Vercel's CDN caches each full URL for 5 minutes (prices must stay fresh) and
// serves the stale copy for a while during refresh, so crawlers and repeat
// visitors rarely trigger a slow upstream Yahoo call.
const CACHE = "public, s-maxage=300, stale-while-revalidate=600";
const SLOW_CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";

export async function GET(req: NextRequest, { params }: { params: Promise<{ route: string }> }) {
  const { route } = await params;
  const call = resolveYahooRoute(route, req.nextUrl.searchParams);
  if (!call) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if ("badRequest" in call) return NextResponse.json({ error: call.badRequest }, { status: 400 });
  if ("empty" in call) return NextResponse.json(call.empty);
  try {
    const body = await callYahoo(call.tool, call.args);
    return NextResponse.json(body, { headers: { "Cache-Control": SLOW_ROUTES.has(route) ? SLOW_CACHE : CACHE } });
  } catch (error) {
    // Log the real cause server-side; never leak upstream details to the client.
    console.error(`yahoo/${route}:`, error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
