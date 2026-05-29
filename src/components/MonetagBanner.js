"use client";

import React from "react";

export default function MonetagBanner({ zoneId, width, height, style = {} }) {
  if (!zoneId) {
    // Elegant, premium glassmorphic placeholder when Zone ID is not configured yet
    return (
      <div
        className="w-full h-full rounded-xl border border-slate-800/60 bg-slate-950/20 backdrop-blur-md flex flex-col items-center justify-center p-4 transition-all duration-300 hover:border-orange-500/20 shadow-inner select-none"
        style={{ minHeight: height, ...style }}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 border border-slate-800 text-slate-500 mb-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-5 h-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
            />
          </svg>
        </div>
        <span className="text-xs font-semibold text-slate-400 tracking-wide font-sans">
          إعلان آمن ونظيف
        </span>
        <span className="text-[10px] text-slate-600 mt-1 font-mono">
          Zone {width}x{height}
        </span>
      </div>
    );
  }

  // Isolation pattern using srcDoc is the most robust way in Next.js to prevent
  // script execution blocking the main UI or crashing due to global namespace conflicts.
  const srcDocHtml = `
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <style>
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            height: 100% !important;
            overflow: hidden !important;
            background: transparent !important;
            display: flex;
            justify-content: center;
            align-items: center;
          }
          iframe {
            max-width: 100% !important;
            max-height: 100% !important;
            border: none !important;
            overflow: hidden !important;
          }
        </style>
      </head>
      <body>
        <div id="container-${zoneId}"></div>
        <script async="async" data-cfasync="false" src="//gooloust.com/act/files/micro.tag.min.js?z=${zoneId}"></script>
      </body>
    </html>
  `;

  return (
    <iframe
      srcDoc={srcDocHtml}
      width={width}
      height={height}
      scrolling="no"
      frameBorder="0"
      style={{
        border: "none",
        overflow: "hidden",
        display: "block",
        margin: "0 auto",
        background: "transparent",
        ...style,
      }}
      title={`Monetag Advertisement ${width}x${height}`}
    />
  );
}
