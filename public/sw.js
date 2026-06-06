// Minimal Service Worker to satisfy PWA installation criteria
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// A dummy fetch event is required for Chrome/Safari installability prompts
self.addEventListener("fetch", (event) => {
  // Pass-through without modifications
});
