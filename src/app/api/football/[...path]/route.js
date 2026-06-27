import { NextResponse } from "next/server";
import { fetchFromApiFootball } from "@/lib/apiFootball";
import axios from "axios";

const LEAGUE_MAPPING = {
  "16": { apiFootballId: 1, season: 2026 },    // World Cup 2026
  "7": { apiFootballId: 2, season: 2025 },     // Champions League
  "17": { apiFootballId: 39, season: 2025 },   // Premier League
  "8": { apiFootballId: 140, season: 2025 },   // La Liga
  "35": { apiFootballId: 78, season: 2025 },   // Bundesliga
  "23": { apiFootballId: 135, season: 2025 },  // Serie A
  "34": { apiFootballId: 61, season: 2025 },   // Ligue 1
  "955": { apiFootballId: 307, season: 2025 }, // Saudi Pro League
  "808": { apiFootballId: 233, season: 2025 }, // Egypt Premier League
  "679": { apiFootballId: 3, season: 2025 },    // Europa League
  "200": { apiFootballId: 239, season: 2025 }, // Morocco Botola Pro
};

export const dynamic = "force-dynamic";

export async function GET(req, { params }) {
  try {
    const incomingSecret = req.headers.get("x-internal-secret");
    const INTERNAL_SECRET = process.env.INTERNAL_API_SECRET;
    if (INTERNAL_SECRET && (!incomingSecret || incomingSecret !== INTERNAL_SECRET)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { path } = await params;
    const pathStr = Array.isArray(path) ? path.join("/") : path;
    const { searchParams } = new URL(req.url);
    const queryParams = Object.fromEntries(searchParams.entries());

    // 1. Handle image proxying
    if (pathStr.includes("/image") || pathStr.endsWith("/logo")) {
      let cdnUrl = "";
      if (pathStr.includes("team/")) {
        const match = pathStr.match(/team\/(\d+)/);
        if (match) cdnUrl = `https://media.api-sports.io/football/teams/${match[1]}.png`;
      } else if (pathStr.includes("player/")) {
        const match = pathStr.match(/player\/(\d+)/);
        if (match) cdnUrl = `https://media.api-sports.io/football/players/${match[1]}.png`;
      } else if (pathStr.includes("unique-tournament/")) {
        const match = pathStr.match(/unique-tournament\/(\d+)/);
        if (match) {
          const tournamentId = match[1];
          if (LEAGUE_MAPPING[tournamentId]) {
            cdnUrl = `https://media.api-sports.io/football/leagues/${LEAGUE_MAPPING[tournamentId].apiFootballId}.png`;
          } else {
            cdnUrl = `https://api.sofascore.com/api/v1/unique-tournament/${tournamentId}/image`;
          }
        }
      }

      if (cdnUrl) {
        try {
          const res = await axios.get(cdnUrl, { responseType: "arraybuffer", timeout: 8000 });
          return new NextResponse(Buffer.from(res.data), {
            headers: {
              "Content-Type": res.headers["content-type"] || "image/png",
              "Cache-Control": "public, max-age=31536000, immutable",
            },
          });
        } catch (imgErr) {
          console.warn("[Football Proxy Image Fetch Fail]", cdnUrl, imgErr.message);
          // Return a 1px transparent PNG fallback
          const transparentPng = Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
            "base64"
          );
          return new NextResponse(transparentPng, {
            headers: {
              "Content-Type": "image/png",
              "Cache-Control": "public, max-age=86400", // Cache broken state for 1 day
            },
          });
        }
      }
    }

    // 2. Handle generic API queries
    const data = await fetchFromApiFootball(pathStr, queryParams);
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch (error) {
    console.error("[Football Proxy Route Error]", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
