export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { search } from "@/lib/catalog";
import { publicHydraFailure } from "@/lib/hydrahd";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length > 100) return NextResponse.json({ error: "Search query must be 100 characters or fewer" }, { status: 400 });
  if (!q) return NextResponse.json({ items: [], total: 0 });
  try {
    return NextResponse.json(await search(q), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
  } catch (error) {
    const failure = publicHydraFailure(error);
    return NextResponse.json({ error: failure.category === "application_error" ? "Search processing failed" : "HydraHD upstream unavailable", category: failure.category, ...(failure.upstreamStatus ? { upstreamStatus: failure.upstreamStatus } : {}) }, { status: 502 });
  }
}
