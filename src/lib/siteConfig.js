// Configuration file for dynamic site domain settings

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL 
  ? process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "") 
  : "https://www.yallahsoot.com";

let hostname = "www.yallahsoot.com";
try {
  hostname = new URL(SITE_URL).hostname;
} catch (e) {}

export const SITE_HOST = hostname;
