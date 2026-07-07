import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import LiveMatch from "@/models/LiveMatch";
import { fetchSofaScoreEvents } from "@/lib/sofascore";
import { generateMatchSlug } from "@/lib/matchSlug";
import { pingGoogleIndexBatch } from "@/lib/googleIndexing";
import { pingIndexNowBatch } from "@/lib/indexNow";
import { SITE_URL } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date");

  if (!date) {
    return NextResponse.json(
      { error: "Date parameter is required (YYYY-MM-DD)" },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    // Calculate yesterday's date
    const [year, month, day] = date.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    d.setDate(d.getDate() - 1);
    const yYear = d.getFullYear();
    const yMonth = String(d.getMonth() + 1).padStart(2, "0");
    const yDay = String(d.getDate()).padStart(2, "0");
    const yesterdayStr = `${yYear}-${yMonth}-${yDay}`;

    const liveMatches = await LiveMatch.findOne({ date }).lean();
    const yesterdayDoc = await LiveMatch.findOne({ date: yesterdayStr }).lean();

    const matches = liveMatches && Array.isArray(liveMatches.matches)
      ? liveMatches.matches
      : [];
    const yesterdayMatches = yesterdayDoc && Array.isArray(yesterdayDoc.matches)
      ? yesterdayDoc.matches
      : [];

    // ====== MERGE SOFASCORE DATA FOR TODAY ======
    try {
      const sofaData = await fetchSofaScoreEvents(date);
      const events = sofaData.events || [];
      if (events.length > 0) {
        matches.forEach((match) => {
          const event = events.find(
            (e) => e.id?.toString() === match.id?.toString(),
          );
          if (event) {
            const isLive = event.status?.type === "inprogress";
            const isFinished = event.status?.type === "finished";

            let status = "COMING_SOON";
            if (isLive) status = "LIVE";
            else if (isFinished) status = "ENDED";
            else if (event.status?.type === "postponed") status = "postponed";
            else if (event.status?.type === "canceled") status = "canceled";

            match.status = status;
            match.time = new Date(
              event.startTimestamp * 1000,
            ).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            });

            if (event.homeScore?.display !== undefined) {
              match.home = match.home || {};
              match.home.score = event.homeScore.display;
            }
            if (event.awayScore?.display !== undefined) {
              match.away = match.away || {};
              match.away.score = event.awayScore.display;
            }
          }
        });
      }
    } catch (err) {
      console.warn(
        "Failed to fetch fresh sofascore data for Yallashoot live-matches:",
        err.message,
      );
    }

    // ====== MERGE SOFASCORE DATA FOR YESTERDAY ======
    if (yesterdayMatches.length > 0) {
      try {
        const sofaDataYesterday = await fetchSofaScoreEvents(yesterdayStr);
        const eventsYesterday = sofaDataYesterday.events || [];
        if (eventsYesterday.length > 0) {
          yesterdayMatches.forEach((match) => {
            const event = eventsYesterday.find(
              (e) => e.id?.toString() === match.id?.toString(),
            );
            if (event) {
              const isLive = event.status?.type === "inprogress";
              const isFinished = event.status?.type === "finished";

              let status = "COMING_SOON";
              if (isLive) status = "LIVE";
              else if (isFinished) status = "ENDED";
              else if (event.status?.type === "postponed") status = "postponed";
              else if (event.status?.type === "canceled") status = "canceled";

              match.status = status;
              match.time = new Date(
                event.startTimestamp * 1000,
              ).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              });

              if (event.homeScore?.display !== undefined) {
                match.home = match.home || {};
                match.home.score = event.homeScore.display;
              }
              if (event.awayScore?.display !== undefined) {
                match.away = match.away || {};
                match.away.score = event.awayScore.display;
              }
            }
          });
        }
      } catch (err) {
        console.warn(
          "Failed to fetch fresh sofascore data for yesterday's live-matches:",
          err.message,
        );
      }
    }

    // Filter live matches from yesterday
    const now = new Date();
    const yesterdayLiveMatches = yesterdayMatches.filter((match) => {
      const isLive = match.status === "LIVE" || match.status === "inprogress" || match.status === "live";
      const isFinished = ["ENDED", "finished", "canceled", "postponed", "ended"].includes(match.status);

      if (isFinished) return false;
      if (isLive) return true;

      if (match.startTime) {
        const start = new Date(match.startTime);
        if (!isNaN(start.getTime())) {
          const duration = 180; // 3 hours in minutes
          const end = new Date(start.getTime() + duration * 60 * 1000);
          return now >= start && now <= end;
        }
      }
      return false;
    });

    const combinedMatches = [...yesterdayLiveMatches, ...matches];

    return NextResponse.json({
      ...(liveMatches || { date, matches: [] }),
      matches: combinedMatches,
    });
  } catch (error) {
    console.error("Error fetching live matches:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}// ─── POST: Create / Update matches for a date ───────────────────────────────────────────────────
// Body: { date: "YYYY-MM-DD", matches: [...] }
// This upserts the match record and pings Google to index new URLs immediately.
export async function POST(req) {
  // Optional admin secret guard
  const adminSecret = req.headers.get("x-admin-secret");
  if (
    process.env.ADMIN_SECRET &&
    adminSecret !== process.env.ADMIN_SECRET
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { date, matches } = body;

  if (!date || !Array.isArray(matches)) {
    return NextResponse.json(
      { error: "Body must contain 'date' (string) and 'matches' (array)" },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    // Upsert: create if not exists, replace matches array if exists
    const result = await LiveMatch.findOneAndUpdate(
      { date },
      { $set: { matches } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    // ── Ping Google + Bing for each new match URL (fire-and-forget) ──────
    const urls = matches
      .filter((m) => m.id)
      .map((m) => `${SITE_URL}/match/${generateMatchSlug(m)}`);

    // Don't await — both run in the background so the API response is instant
    pingGoogleIndexBatch(urls).catch(() => {});
    pingIndexNowBatch(urls).catch(() => {});
    // ── Ping Bing Sitemap (notifies Bing crawler of sitemap update) ──
    fetch(`https://www.bing.com/ping?sitemap=${SITE_URL}/sitemap.xml`).catch(() => {});

    return NextResponse.json({
      success: true,
      date,
      matchCount: matches.length,
      docId: result._id,
      indexingUrls: urls,
    });
  } catch (error) {
    console.error("Error saving live matches:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

