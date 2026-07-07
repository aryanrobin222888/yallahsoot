/**
 * add-sc-owner.js
 *
 * One-time script: grants the service account ownership of the site
 * in Google Search Console via the API (bypasses the UI limitation).
 *
 * Run: node scripts/add-sc-owner.js
 *
 * Requirements:
 *   - GOOGLE_INDEXING_KEY_PATH set in .env.local (path to the JSON key file)
 *   - The Search Console API must be enabled in the Google Cloud project
 *   - Your OWN Google account must already be a verified owner of the site
 */

const fs = require("fs");
const path = require("path");

let SITE_URL = "https://www.yallahsoot.com/"; // must match Search Console property exactly
const SERVICE_ACCOUNT_EMAIL = "yallashoot-indexer@yallashoot-indexing.iam.gserviceaccount.com";
const KEY_PATH = path.join(__dirname, "../google-indexing-key.json");

// ── Build JWT and get access token ──────────────────────────────────────────
async function getAccessToken() {
  const key = JSON.parse(fs.readFileSync(KEY_PATH, "utf-8"));
  const now = Math.floor(Date.now() / 1000);

  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    iss: key.client_email,
    scope: "https://www.googleapis.com/auth/webmasters",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  })).toString("base64url");

  const signingInput = `${header}.${payload}`;

  const { createSign } = require("crypto");
  const sign = createSign("RSA-SHA256");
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

async function main() {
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
    let rawUrl = process.env.NEXT_PUBLIC_SITE_URL.trim();
    if (!rawUrl.endsWith("/")) rawUrl += "/";
    SITE_URL = rawUrl;
  }

  console.log("🔑 Getting access token...");
  const token = await getAccessToken();
  console.log("✅ Token obtained.");

  // Check current users on the property
  console.log(`\n📋 Fetching current users for ${SITE_URL}...`);
  const listRes = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE_URL)}/users`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const listData = await listRes.json();

  if (!listRes.ok) {
    console.error("❌ Failed to list users:", JSON.stringify(listData, null, 2));
    console.log("\n💡 Make sure the Search Console API is enabled at:");
    console.log("   https://console.cloud.google.com/apis/library/searchconsole.googleapis.com");
    process.exit(1);
  }

  const existing = (listData.siteUsers || []).find(u => u.email === SERVICE_ACCOUNT_EMAIL);
  if (existing) {
    console.log(`✅ Service account already has access: ${existing.email} (${existing.permissionLevel})`);
    process.exit(0);
  }

  // Add the service account as an owner
  console.log(`\n➕ Adding ${SERVICE_ACCOUNT_EMAIL} as siteOwner...`);
  const addRes = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE_URL)}/users/${encodeURIComponent(SERVICE_ACCOUNT_EMAIL)}`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ permissionLevel: "siteOwner" }),
    }
  );

  if (addRes.status === 204 || addRes.ok) {
    console.log("✅ SUCCESS! Service account added as siteOwner.");
    console.log("   The Indexing API should now work.");
  } else {
    const errData = await addRes.json().catch(() => ({}));
    console.error(`❌ Failed (${addRes.status}):`, JSON.stringify(errData, null, 2));

    if (addRes.status === 403) {
      console.log("\n💡 403 = The service account itself cannot grant itself ownership.");
      console.log("   You need to run this script authenticated as YOUR Google account.");
      console.log("   See the README note below.");
    }
  }
}

main().catch((err) => {
  console.error("Fatal error:", err.message);
  process.exit(1);
});
