"use client";

import React, { useEffect } from "react";

export default function CappedPopunder() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const POPUNDER_KEY = "ys_popunder_capped_1h";
    const lastTriggered = localStorage.getItem(POPUNDER_KEY);
    const now = Date.now();

    // 1 hour in milliseconds (60m * 60s * 1000ms)
    const ONE_HOUR = 60 * 60 * 1000;

    // If the popunder was already triggered in the last 1 hour, skip entirely!
    if (lastTriggered && now - parseInt(lastTriggered, 10) < ONE_HOUR) {
      return;
    }

    const triggerPopunder = () => {
      // Set the timestamp in localStorage immediately to block any further popunders
      localStorage.setItem(POPUNDER_KEY, Date.now().toString());

      // Dynamically construct and insert the HilltopAds capped popunder script
      const script = document.createElement("script");
      script.src = "https://scrawnyslice.com/cUDk9n6.bL2B5glJSjWHQt9tNmzeAb4iO-TIMlzbNOye0v3RMrDRg-5fMVzTQzx_";
      script.async = true;
      script.referrerPolicy = "no-referrer-when-downgrade";

      // Pass the empty settings configuration exactly like the original HilltopAds tag
      window.isc = {};
      script.onload = () => {
        console.log("[ys] Capped Popunder successfully initialized.");
      };

      document.body.appendChild(script);

      // Clean up the event listener immediately after triggering the script
      document.removeEventListener("click", triggerPopunder);
    };

    // Attach the event listener to catch the first user interaction (click) on the page
    document.addEventListener("click", triggerPopunder);

    return () => {
      document.removeEventListener("click", triggerPopunder);
    };
  }, []);

  return null; // Headless component, renders no HTML
}
