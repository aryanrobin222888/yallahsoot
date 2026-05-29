"use client";

import React from "react";

export default function HilltopBanner({ url, width = 300, height = 250, style = {} }) {
  if (!url) return null;

  // HilltopAds banners use document.write and document.scripts insertion which can cause
  // severe performance lag or React crashes if executed in the main tree.
  // We isolate it inside a secure, transparent iframe using srcDoc for absolute safety and speed.
  const srcDocHtml = `
    <!DOCTYPE html>
    <html>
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
        </style>
      </head>
      <body>
        <script>
          (function(qtm){
            var d = document,
                s = d.createElement('script'),
                l = d.scripts[d.scripts.length - 1];
            s.settings = qtm || {};
            s.src = "${url.startsWith('http') ? url : 'https:' + url}";
            s.async = true;
            s.referrerPolicy = 'no-referrer-when-downgrade';
            l.parentNode.insertBefore(s, l);
          })({})
        </script>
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
      title={`HilltopAds Banner ${width}x${height}`}
    />
  );
}
