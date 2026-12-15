export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { search } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  if (q.length > 100) return NextResponse.json({ error: "Search query must be 100 characters or fewer" }, { status: 400 });
  if (!q) return NextResponse.json({ items: [], total: 0 });
  try {
    return NextResponse.json(await search(q), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
  } catch {
    return NextResponse.json({ error: "Search temporarily unavailable" }, { status: 502 });
  }
}
