/**
 * scripts/ping-dead-links.js
 *
 * Command line tool to submit a list of dead/deleted links to IndexNow.
 *
 * Usage:
 *   node scripts/ping-dead-links.js https://yellashoots.com/match/old-link-1 https://yellashoots.com/match/old-link-2
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

// Try to load dotenv config if available
try {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach(line => {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let value = match[2] || '';
        if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
        if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
        process.env[key] = value;
      }
    });
  }
} catch (e) {
  // Ignore env loading errors
}

const INDEXNOW_KEY = process.env.INDEXNOW_KEY || "0a54166f64e0492eb7c27829b8dbfa76";
let SITE_HOST = "www.yallahsoot.com";
let SITE_URL = "https://www.yallahsoot.com";

if (process.env.NEXT_PUBLIC_SITE_URL) {
  SITE_URL = process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  try {
    SITE_HOST = new URL(SITE_URL).hostname;
  } catch (e) {}
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.log("Usage: node scripts/ping-dead-links.js <url1> [url2] [url3] ...");
  process.exit(0);
}

// Filter and validate URLs
const urls = args.filter(url => {
  if (!url.startsWith(SITE_URL) && !url.includes(SITE_HOST)) {
    console.warn(`[Warning] Skipping invalid URL (must belong to ${SITE_HOST}): ${url}`);
    return false;
  }
  return true;
});

if (urls.length === 0) {
  console.error("No valid URLs to submit.");
  process.exit(1);
}

console.log(`Submitting ${urls.length} URLs to IndexNow...`);

const data = JSON.stringify({
  host: SITE_HOST,
  key: INDEXNOW_KEY,
  keyLocation: `https://${SITE_HOST}/${INDEXNOW_KEY}.txt`,
  urlList: urls
});

const options = {
  hostname: 'api.indexnow.org',
  port: 443,
  path: '/indexnow',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(data)
  }
};

const req = https.request(options, (res) => {
  console.log(`IndexNow Server Response Status: ${res.statusCode}`);
  let responseData = '';
  res.on('data', (chunk) => {
    responseData += chunk;
  });
  res.on('end', () => {
    if (res.statusCode === 200 || res.statusCode === 202) {
      console.log('✓ Successfully notified IndexNow of dead links!');
      console.log('Submitted URLs:');
      urls.forEach(u => console.log(`  - ${u}`));
    } else {
      console.error(`✗ Failed with status: ${res.statusCode}`);
      console.error('Response:', responseData);
    }
  });
});

req.on('error', (error) => {
  console.error('Error sending request to IndexNow:', error);
});

req.write(data);
req.end();
