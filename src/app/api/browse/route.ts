export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { browse } from "@/lib/catalog";
export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get("category") ?? "movies";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? 1) || 1);
  if (!["movies", "series", "popular"].includes(category)) return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  try { return NextResponse.json(await browse(category, page)); }
  catch { return NextResponse.json({ error: "Catalog temporarily unavailable" }, { status: 502 }); }
}