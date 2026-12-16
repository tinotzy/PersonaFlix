import { NextRequest, NextResponse } from "next/server";
import { searchMovie } from "@/lib/haidar";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q") ?? "";
    const result = await searchMovie(q.trim().slice(0, 100));
    return NextResponse.json(result.status ? result : { status: false, source: "haidarplay", error: "Upstream search unavailable", query: q, total: 0, results: [] }, { status: result.status ? 200 : 502 });
  } catch (e: any) {
    return NextResponse.json({ status: false, source: "haidarplay", error: e.message || "Unknown" }, { status: 500 });
  }
}
export const maxDuration = 60;
