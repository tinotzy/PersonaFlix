import {NextRequest, NextResponse} from "next/server";

export async function GET(req: NextRequest) {
  try {
    return NextResponse.json({
      status: true,
      source: "haidarplay",
      note: "Tabs endpoint specified by HaidarPlay API spec; no dedicated adapter function available in source code yet. Use /api/haidar/search or /api/haidar/home for discovery.",
      available: false
    }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ status: false, source: "haidarplay", error: e.message || "Unknown" }, { status: 500 });
  }
}
export const maxDuration = 60;
