import { NextRequest, NextResponse } from "next/server";
import { getHome } from "@/lib/haidar";

export async function GET(req: NextRequest) {
  try {
    const result = await getHome();
    if (!result.status) return NextResponse.json({ status: false, source: "haidarplay", error: "Upstream home unavailable" }, { status: 502 });
    return NextResponse.json(result); // adapter already formats; pass through safely
  } catch (e: any) {
    return NextResponse.json({ status: false, source: "haidarplay", error: e.message || "Unknown" }, { status: 500 });
  }
}
export const maxDuration = 60;
