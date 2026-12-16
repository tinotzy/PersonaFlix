import {NextRequest, NextResponse} from "next/server";
import {getRecommendations} from "@/lib/haidar";

export async function GET(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id") || "";
    if (!id || id.length > 200) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    const result = await getRecommendations(id);
    return NextResponse.json(result.status ? result : { status: false, source: "haidarplay", error: result.error || "Upstream unavailable", url: id }, { status: result.status ? 200 : 502 });
  } catch (e: any) {
    return NextResponse.json({ status: false, source: "haidarplay", error: e.message || "Unknown" }, { status: 500 });
  }
}
export const maxDuration = 60;
