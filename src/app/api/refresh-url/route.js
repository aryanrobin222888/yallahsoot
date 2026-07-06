import { NextResponse } from "next/server";
import { signStreamUrl } from "@/lib/secure-link";
import connectDB from "@/lib/db";
import LiveMatch from "@/models/LiveMatch";
import { extractIdFromSlug } from "@/lib/matchSlug";

export const dynamic = "force-dynamic";

/**
 * Lightweight endpoint to refresh an expired signed stream URL.
 * Used by VideoPlayer when hls.js encounters a 403/410 (URL expired).
 *
 * POST /api/refresh-url
 * Body: { slug: string, serverIndex: number }
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const slug = body?.slug;
    const serverIndex = body?.serverIndex || 0;

    // Extract real IP and User-Agent
    const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "";
    const userAgent = request.headers.get("user-agent") || "";

    if (!slug || typeof slug !== "string") {
      return NextResponse.json(
        { error: "Missing slug" },
        { status: 400 }
      );
    }

    const matchId = extractIdFromSlug(slug);
    const matchIdNum = Number(matchId);

    const query = isNaN(matchIdNum)
      ? { "matches.id": matchId }
      : { $or: [{ "matches.id": matchId }, { "matches.id": matchIdNum }] };

    await connectDB();
    const liveMatchDoc = await LiveMatch.findOne(query).sort({ _id: -1 }).lean();

    if (!liveMatchDoc) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    const match = liveMatchDoc.matches.find(
      (m) => String(m.id) === String(matchId)
    );

    if (!match) {
      return NextResponse.json({ error: "Match not found in list" }, { status: 404 });
    }

    // Resolve raw URL based on serverIndex
    let rawUrl = "";
    if (serverIndex === 0) {
      rawUrl = match.streamUrl;
    } else if (match.alternateStreamUrls && Array.isArray(match.alternateStreamUrls)) {
      rawUrl = match.alternateStreamUrls[serverIndex - 1] || "";
    }

    if (!rawUrl || rawUrl.trim() === "" || rawUrl.includes("iframe")) {
      return NextResponse.json(
        { error: "Stream URL not available" },
        { status: 404 }
      );
    }

    // Replace stream.chofmatch.live with our Edge Domain
    const edgeDomain = process.env.EDGE_DOMAINS?.split(",")[0] || "stream.yalashout.online";
    let normalizedUrl = rawUrl.replace("stream.chofmatch.live", edgeDomain);

    // Strip any existing signing parameters
    let signedUrl = normalizedUrl;
    try {
      const urlObj = new URL(normalizedUrl);
      urlObj.searchParams.delete("md5");
      urlObj.searchParams.delete("expires");
      signedUrl = signStreamUrl(
        urlObj.toString(),
        process.env.STREAM_SECRET_KEY,
        clientIp,
        userAgent
      );
    } catch (e) {
      signedUrl = signStreamUrl(
        normalizedUrl,
        process.env.STREAM_SECRET_KEY,
        clientIp,
        userAgent
      );
    }

    return NextResponse.json(
      { url: signedUrl },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      }
    );
  } catch (error) {
    console.error("Refresh URL API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
