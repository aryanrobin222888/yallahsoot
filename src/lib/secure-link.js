import crypto from "crypto";

/**
 * Signs a stream URL with an MD5 hash and expiration timestamp.
 * Must match the Nginx configuration.
 *
 * @param {string} url - The raw stream URL from the database
 * @param {string} secret - The STREAM_SECRET_KEY
 * @param {string} clientIp - The user's real IP address (unused in the Nginx config, but kept in signature)
 * @param {string} userAgent - The user's User-Agent string
 * @param {number} expiresInSeconds - How long the link is valid (default: 4 hours)
 * @returns {string} The signed stream URL
 */
export function signStreamUrl(
  url,
  secret,
  clientIp,
  userAgent,
  expiresInSeconds = 14400
) {
  if (!url || !secret) return url;

  try {
    const urlObj = new URL(url);
    const path = urlObj.pathname;

    // Calculate expiration timestamp
    const expires = Math.ceil(Date.now() / 1000) + expiresInSeconds;

    // MUST match Nginx secure_link_md5 formula:
    // secure_link_md5 "$secure_link_expires$uri$http_user_agent$stream_secret";
    const stringToHash = `${expires}${path}${userAgent}${secret}`;

    // Generate MD5 hash in base64
    const md5Hash = crypto
      .createHash("md5")
      .update(stringToHash)
      .digest("base64");

    // Replacements for Nginx base64url compatibility
    const urlSafeHash = md5Hash
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=/g, "");

    // Append parameters
    urlObj.searchParams.set("md5", urlSafeHash);
    urlObj.searchParams.set("expires", expires.toString());

    return urlObj.toString();
  } catch (error) {
    console.error("Error signing URL:", error);
    return url;
  }
}
