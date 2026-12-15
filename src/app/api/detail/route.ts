import { NextRequest, NextResponse } from "next/server";
import { detail } from "@/lib/catalog";
import { isAllowedPlayerUrl } from "@/lib/safe-url";
export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const season = Math.max(1, Number(req.nextUrl.searchParams.get("season") || 1) || 1);
  const episode = Math.max(1, Number(req.nextUrl.searchParams.get("episode") || 1) || 1);
  if (!id || id.length > 1000) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  try {
    const data = await detail(id, season, episode);
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ...data, servers: data.servers.filter(server => isAllowedPlayerUrl(server.embedUrl)) });
  } catch (error) { console.error("PersonaFlix detail error:", error); return NextResponse.json({ error: "Detail temporarily unavailable" }, { status: 502 }); }
}