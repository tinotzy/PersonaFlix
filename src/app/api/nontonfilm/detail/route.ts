import { NextRequest, NextResponse } from "next/server";
import { detailProvider } from "@/lib/nontonfilm-adapter";

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id") ?? "";
    if (!id || id.length > 1000) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    const safeId = id.trim();
    if (!safeId || safeId.length > 1000 || safeId.includes("\\") || safeId.includes("..")) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    const result = await detailProvider(safeId);
    if (!result.ok) return NextResponse.json({ status: false, source: "nontonfilm.digital", error: result.error || "Upstream detail failed", url: safeId }, { status: 502 });
    return NextResponse.json({ ...result.data, status: true, source: "nontonfilm.digital" }, { status: 200 });
  } catch (e) {
    return NextResponse.json({ status: false, source: "nontonfilm.digital", error: (e as Error).message }, { status: 500 });
  }
}

export const maxDuration = 60;
