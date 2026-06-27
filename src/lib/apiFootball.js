import axios from "axios";
import connectDB from "@/lib/db";
import FootballCache from "@/models/FootballCache";

const API_FOOTBALL_URL = process.env.API_FOOTBALL_URL || "https://v3.football.api-sports.io";
const API_FOOTBALL_KEY = process.env.API_FOOTBALL_KEY;

function getCacheTTL(endpoint, params) {
  // 1. Head-to-head (H2H) and predictions: 24 hours
  if (endpoint.includes("fixtures/headtohead") || endpoint === "predictions") {
    return 3600 * 24; // 24 hours
  }

  // 2. Standings, top scorers, and team statistics: 24 hours
  if (endpoint.includes("standings") || endpoint.includes("topscorers") || endpoint.includes("teams/statistics")) {
    return 3600 * 24; // 24 hours
  }

  // 3. Player squads & profiles: 7 days
  if (endpoint.includes("players/squads") || endpoint === "players") {
    return 3600 * 24 * 7; // 7 days
  }

  // 4. Transfers: 3 days
  if (endpoint === "transfers") {
    return 3600 * 24 * 3; // 3 days
  }

  // 5. Coaches: 7 days
  if (endpoint === "coaches") {
    return 3600 * 24 * 7; // 7 days
  }

  // 6. Odds (Pre-match or Live): 1 hour
  if (endpoint === "odds" || endpoint.includes("odds")) {
    return 3600; // 1 hour
  }
  
  // 7. Fixtures list, cache for 15 mins
  if (endpoint === "fixtures" && !params.id) {
    return 900; 
  }
  
  // 8. Live stats, lineups, and match incidents: 30 seconds if live, otherwise 15 minutes
  if (endpoint.startsWith("fixtures/")) {
    return 60; // 1 minute default for live match assets
  }

  return 3600; // 1 hour default
}

export async function fetchFromApiFootball(endpoint, params = {}, customTtl = null) {
  if (!API_FOOTBALL_KEY) {
    throw new Error("API_FOOTBALL_KEY is not defined in environment variables");
  }

  // Construct a unique cache key based on endpoint and query parameters
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}=${params[key]}`)
    .join("&");
  const cacheKey = `${API_FOOTBALL_URL}/${endpoint}?${sortedParams}`;

  // 1. Try to read from MongoDB cache first
  try {
    await connectDB();
    const cached = await FootballCache.findOne({ url: cacheKey });
    if (cached && new Date() < new Date(cached.expiresAt)) {
      return cached.data;
    }
  } catch (dbErr) {
    console.error("[Football Cache Read Error]", dbErr.message);
  }

  // 2. Fetch fresh data from API-Football
  console.log(`[API-Football] Fetching fresh data for endpoint: ${endpoint} with params:`, params);
  const response = await axios.get(`${API_FOOTBALL_URL}/${endpoint}`, {
    params,
    headers: {
      "x-apisports-key": API_FOOTBALL_KEY,
    },
    timeout: 10000,
  });

  const apiData = response.data;

  // 3. Write to MongoDB cache
  if (apiData && !apiData.errors?.length) {
    try {
      const ttl = customTtl !== null ? customTtl : getCacheTTL(endpoint, params);
      const expiresAt = new Date(Date.now() + ttl * 1000);
      
      await connectDB();
      await FootballCache.findOneAndUpdate(
        { url: cacheKey },
        {
          url: cacheKey,
          data: apiData,
          expiresAt,
        },
        { upsert: true }
      );
    } catch (cacheErr) {
      console.error("[Football Cache Write Error]", cacheErr.message);
    }
  }

  return apiData;
}
