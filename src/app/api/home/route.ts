export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { getHome } from "@/lib/catalog";
import { publicHydraFailure } from "@/lib/hydrahd";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return NextResponse.json(await getHome(), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }); }
  catch (error) {
    const failure = publicHydraFailure(error);
    return NextResponse.json({ error: failure.category === "application_error" ? "Catalog processing failed" : "HydraHD upstream unavailable", category: failure.category, ...(failure.upstreamStatus ? { upstreamStatus: failure.upstreamStatus } : {}) }, { status: 502 });
  }
}