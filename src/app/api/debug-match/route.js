import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import LiveMatch from "@/models/LiveMatch";
import { extractIdFromSlug } from "@/lib/matchSlug";
import { fetchFromSofaScore } from "@/lib/sofascore";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const slug = "senegal-iraq-1539074";
  const debugInfo = {
    slug,
    dbConnection: "unknown",
    query: null,
    recordFound: false,
    matchInRecord: false,
    sofaFallback: "not-tried",
    error: null,
    matchResult: null,
  };

  try {
    console.log("[Debug Match] Connecting to DB...");
    await connectDB();
    debugInfo.dbConnection = "success";

    const matchId = extractIdFromSlug(slug);
    const matchIdNum = Number(matchId);
    debugInfo.matchId = matchId;
    debugInfo.matchIdNum = matchIdNum;

    const query = isNaN(matchIdNum)
      ? { "matches.id": matchId }
      : { $or: [{ "matches.id": matchId }, { "matches.id": matchIdNum }] };
    debugInfo.query = query;

    console.log("[Debug Match] Querying LiveMatch...");
    const record = await LiveMatch.findOne(query).lean();
    
    if (record) {
      debugInfo.recordFound = true;
      debugInfo.recordId = record._id;
      debugInfo.recordDate = record.date;
      
      const match = record.matches.find((m) => String(m.id) === String(matchId));
      if (match) {
        debugInfo.matchInRecord = true;
        debugInfo.matchResult = match;
      }
    }

    if (!debugInfo.matchResult) {
      debugInfo.sofaFallback = "trying";
      console.log("[Debug Match] Trying SofaScore fallback...");
      try {
        const sofaRes = await fetchFromSofaScore(`https://api.sofascore.com/api/v1/event/${matchId}`);
        if (sofaRes && sofaRes.data && sofaRes.data.event) {
          debugInfo.sofaFallback = "success";
          debugInfo.sofaEvent = sofaRes.data.event;
          
          const event = sofaRes.data.event;
          const isLive = event.status?.type === "inprogress";
          const isFinished = ["finished", "ended"].includes(event.status?.type);

          let status = "COMING_SOON";
          if (isLive) status = "LIVE";
          else if (isFinished) status = "ENDED";

          debugInfo.matchResult = {
            id: String(event.id),
            status,
            home: { name: event.homeTeam?.name },
            away: { name: event.awayTeam?.name }
          };
        } else {
          debugInfo.sofaFallback = "failed-no-event";
          debugInfo.sofaResponse = sofaRes;
        }
      } catch (sofaErr) {
        debugInfo.sofaFallback = `error: ${sofaErr.message}`;
      }
    }

    return NextResponse.json(debugInfo);
  } catch (err) {
    console.error("[Debug Match] Global error:", err);
    debugInfo.error = {
      message: err.message,
      stack: err.stack,
    };
    return NextResponse.json(debugInfo, { status: 500 });
  }
}
