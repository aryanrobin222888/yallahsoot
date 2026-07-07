import { NextResponse } from "next/server";
import { fetchFromSofaScore } from "@/lib/sofascore";

export const dynamic = "force-dynamic";
import { SITE_URL } from "@/lib/siteConfig";

// ─── Internal Ecosystem Config ────────────────────────────────────────────────
const INTERNAL_SECRET = process.env.INTERNAL_API_SECRET;
const ALLOWED_ORIGINS = [
  "https://kooralive-stream.online",
  "https://www.kooralive-stream.online",
  "https://goolza.com",
  "https://www.goolza.com",
  "https://yallashoot-live.site",
  "https://www.yallashoot-live.site",
];

function getCorsHeaders(origin) {
  const isAllowed = ALLOWED_ORIGINS.includes(origin || "");
  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : SITE_URL,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-internal-secret",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

// Preflight handler (required for cross-origin requests)
export async function OPTIONS(req) {
  const origin = req.headers.get("origin") || "";
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

// In-memory cache for proxied requests (2 min TTL)
const proxyCache = new Map();
const CACHE_TTL = 120 * 1000;

export async function GET(req, { params }) {
  const origin = req.headers.get("origin") || "";
  const corsHeaders = getCorsHeaders(origin);

  let pathStr = "";
  try {
    const { path } = await params;
    pathStr = Array.isArray(path) ? path.join("/") : path;
    const { search } = new URL(req.url);
    const sofaUrl = `https://api.sofascore.com/api/v1/${pathStr}${search}`;

    // ── Secret validation: only reject if secret is PRESENT but WRONG ─────────
    // (yallashoot's own frontend never sends the header, so this doesn't block it)
    const incomingSecret = req.headers.get("x-internal-secret");
    if (incomingSecret && INTERNAL_SECRET && incomingSecret !== INTERNAL_SECRET) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401, headers: corsHeaders }
      );
    }

    const isImage = pathStr.includes("/image") || pathStr.endsWith("/logo");

    // Check memory cache (skip for binary image streams)
    if (!isImage) {
      const now = Date.now();
      const cached = proxyCache.get(pathStr);
      if (cached && now - cached.timestamp < CACHE_TTL) {
        return NextResponse.json(cached.data, { headers: corsHeaders });
      }
    }

    const { data, contentType } = await fetchFromSofaScore(sofaUrl, {
      responseType: isImage ? "arraybuffer" : "json",
    });

    if (isImage) {
      return new NextResponse(Buffer.from(data), {
        headers: {
          ...corsHeaders,
          "Content-Type": contentType || "image/png",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    // Cache JSON responses
    proxyCache.set(pathStr, { timestamp: Date.now(), data });

    return NextResponse.json(data, {
      headers: {
        ...corsHeaders,
        "Cache-Control": "public, max-age=120",
      },
    });
  } catch (error) {
    console.warn("[SofaScore Proxy Bypass]", error.message);
    const isImage = pathStr.includes("/image") || pathStr.endsWith("/logo");
    if (isImage) {
      const transparentPng = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
        "base64"
      );
      return new NextResponse(transparentPng, {
        headers: {
          ...corsHeaders,
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
    return NextResponse.json({}, { status: 200, headers: corsHeaders });
  }
}
