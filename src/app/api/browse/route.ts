export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { browse } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") ?? "movies";
  const rawPage = req.nextUrl.searchParams.get("page") ?? "1";
  const page = Number(rawPage);
  if (!["movies", "series", "popular"].includes(category)) return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  if (!/^\d+$/.test(rawPage) || !Number.isSafeInteger(page) || page < 1 || page > 500) {
    return NextResponse.json({ error: "Page must be an integer from 1 to 500" }, { status: 400 });
  }
  try {
    return NextResponse.json(await browse(category, page), { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
  } catch {
    return NextResponse.json({ error: "Catalog temporarily unavailable" }, { status: 502 });
  }
}
