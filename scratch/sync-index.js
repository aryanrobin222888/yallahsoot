const mongoose = require("mongoose");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

// Configuration
let SITE_URL = "https://www.yallahsoot.com";
const KEY_PATH = path.join(__dirname, "../google-indexing-key.json");
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/yallashoot";

// Priority Tournament IDs (from TOURNAMENT_MAP)
const PRIORITY_TOURNAMENT_IDS = [
  7, 17, 8, 35, 23, 34, 955, 703, 679
];

/**
 * slug generation logic (simplified version of matchSlug.js)
 */
const AR_MAP = {
  أ: "a", إ: "e", آ: "a", ا: "a", ب: "b", ت: "t", ث: "th", ج: "j",
  ح: "h", خ: "kh", د: "d", ذ: "dh", ر: "r", ز: "z", س: "s", ش: "sh",
  ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f", ق: "q",
  ك: "k", ل: "l", م: "m", ن: "n", ه: "h", و: "w", ي: "y", ى: "a",
  ة: "a", ء: "", ئ: "y", ؤ: "w", لا: "la",
};

function toSlugSegment(name) {
  if (!name) return "team";
  let result = "";
  for (const char of name) {
    result += AR_MAP[char] ?? char;
  }
  return result
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function generateMatchSlug(match) {
  const id = match.id || match._id || "";
  if (match.slug && /^[a-z0-9-]+$/.test(match.slug)) return `${match.slug}-${id}`;
  const homeSegment = toSlugSegment(match.home?.name || "home");
  const awaySegment = toSlugSegment(match.away?.name || "away");
  return `${homeSegment}-vs-${awaySegment}-${id}`;
}

// ── JWT Access Token for Indexing ───────────────────────────────────────────
async function getAccessToken() {
  const keyStr = fs.readFileSync(KEY_PATH, "utf-8");
  const key = JSON.parse(keyStr);
  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    iss: key.client_email,
    scope: "https://www.googleapis.com/auth/indexing",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  })).toString("base64url");

  const signingInput = `${header}.${payload}`;
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(signingInput);
  const signature = sign.sign(key.private_key, "base64url");
  const jwt = `${signingInput}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const data = await res.json();
  if (!data.access_token) throw new Error(`Token error: ${JSON.stringify(data)}`);
  return data.access_token;
}

// ── PING GOOGLE ────────────────────────────────────────────────────────────
async function pingGoogle(url, token) {
  const res = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      url: url,
      type: "URL_UPDATED"
    })
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Unknown error");
  }
}

async function run() {
  // Try loading .env.local if present
  try {
    const envData = fs.readFileSync(path.join(__dirname, "../.env.local"), "utf8");
    envData.split("\n").forEach(line => {
      const match = line.match(/^\s*([^=]+?)\s*=\s*(.*?)\s*$/);
      if (match) {
         process.env[match[1]] = match[2];
      }
    });
  } catch(e) {}

  if (process.env.NEXT_PUBLIC_SITE_URL) {
    SITE_URL = process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }

  console.log("Connecting to Database...");
  const uri = process.env.MONGODB_URI || MONGODB_URI;
  await mongoose.connect(uri);

  const todayStr = new Date().toISOString().split("T")[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  const LiveMatch = mongoose.models.LiveMatch || mongoose.model("LiveMatch", new mongoose.Schema({}, { strict: false }));
  
  const records = await LiveMatch.find({
    date: { $in: [todayStr, tomorrowStr] }
  }).lean();

  let toPing = [];
  records.forEach(route => {
    (route.matches || []).forEach(m => {
      const tId = m.tournament?.uniqueTournament?.id || m.tournament?.id;
      if (tId && PRIORITY_TOURNAMENT_IDS.includes(Number(tId))) {
        const slug = generateMatchSlug(m);
        toPing.push(`${SITE_URL}/match/${slug}`);
      }
    });
  });

  // Remove duplicates
  toPing = [...new Set(toPing)];

  console.log(`Found ${toPing.length} priority matches for today/tomorrow (${todayStr}, ${tomorrowStr}).`);
  
  if (toPing.length > 0) {
    console.log("Getting Indexing API Token...");
    const token = await getAccessToken();

    for (let u of toPing) {
      try {
        await pingGoogle(u, token);
        console.log(`✅ Indexed: ${u}`);
      } catch (err) {
        console.error(`❌ Failed: ${u} - ${err.message}`);
      }
    }
  }

  console.log("Done.");
  process.exit(0);
}

run();
