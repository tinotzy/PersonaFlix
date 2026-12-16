import { NextRequest, NextResponse } from "next/server";
import { getStream } from "@/lib/haidar";

export async function GET(req: NextRequest) {
  try {
    const subjectId = req.nextUrl.searchParams.get("subjectId") || "";
    const se = req.nextUrl.searchParams.get("se");
    const ep = req.nextUrl.searchParams.get("ep");
    const res = req.nextUrl.searchParams.get("res") || "720p";
    if (!subjectId) return NextResponse.json({ status: false, source: "haidarplay", error: "Missing subjectId" }, { status: 400 });
    const result = await getStream(subjectId, se ? parseInt(se, 10) || undefined : undefined, ep ? parseInt(ep, 10) || undefined : undefined, res);
    return NextResponse.json(result.status ? { ...result, status: true } : { status: false, source: "haidarplay", error: result.error || "Upstream stream unavailable", url: null }, { status: result.status ? 200 : 502 });
  } catch (e: any) {
    return NextResponse.json({ status: false, source: "haidarplay", error: e.message || "Unknown" }, { status: 500 });
  }
}
export const maxDuration = 60;
