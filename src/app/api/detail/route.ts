export const runtime = "nodejs";
import { NextRequest, NextResponse } from "next/server";
import { detail } from "@/lib/catalog";
import { isAllowedPlayerUrl } from "@/lib/safe-url";
import { normalizeTitlePath, publicHydraFailure } from "@/lib/hydrahd";

function positiveInteger(raw: string | null): number | null {
  if (raw === null) return 1;
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) && value >= 1 && value <= 1000 ? value : null;
}

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const season = positiveInteger(req.nextUrl.searchParams.get("season"));
  const episode = positiveInteger(req.nextUrl.searchParams.get("episode"));
  if (!id || id.length > 1000) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  if (season === null || episode === null) return NextResponse.json({ error: "Season and episode must be integers from 1 to 1000" }, { status: 400 });

  let safeId: string;
  try { safeId = normalizeTitlePath(id); }
  catch { return NextResponse.json({ error: "Invalid id" }, { status: 400 }); }
  try {
    const data = await detail(safeId, season, episode);
    if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ...data, servers: data.servers.filter((server) => isAllowedPlayerUrl(server.embedUrl)) });
  } catch (error) {
    const failure = publicHydraFailure(error);
    return NextResponse.json({ error: failure.category === "application_error" ? "Detail processing failed" : "HydraHD upstream unavailable", category: failure.category, ...(failure.upstreamStatus ? { upstreamStatus: failure.upstreamStatus } : {}) }, { status: 502 });
  }
}
