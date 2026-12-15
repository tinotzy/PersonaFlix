export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { search } from "@/lib/catalog";
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (!q) return NextResponse.json({ items: [] });
  try { return NextResponse.json(await search(q)); }
  catch { return NextResponse.json({ error: "Search temporarily unavailable" }, { status: 502 }); }
}