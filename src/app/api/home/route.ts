export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { getHome } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return NextResponse.json(await getHome(), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } }); }
  catch { return NextResponse.json({ error: "Catalog temporarily unavailable" }, { status: 502 }); }
}