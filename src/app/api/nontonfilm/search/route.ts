import { NextRequest, NextResponse } from "next/server";
import { searchProvider } from "@/lib/nontonfilm-adapter";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q") ?? "";
    const trimmed = q.trim().slice(0, 100);
    if (!trimmed) return NextResponse.json({ status: true, source: "nontonfilm.digital", query: "", total: 0, results: [] }, { status: 200 });
    const result = await searchProvider(trimmed);
    if (!result.ok) return NextResponse.json({ status: false, source: "nontonfilm.digital", error: result.error || "Upstream search failed", query: trimmed, total: 0, results: [] }, { status: 502 });
    return NextResponse.json({ ...result.data, status: true, source: "nontonfilm.digital" }, { status: 200 });
  } catch (e) {
    return NextResponse.json({ status: false, source: "nontonfilm.digital", error: (e as Error).message }, { status: 500 });
  }
}

export const maxDuration = 60;
