import React from "react";
import MonetagBanner from "./MonetagBanner";
import HilltopBanner from "./HilltopBanner";

export default function LeftSidebarAds() {
  const leftZoneId = process.env.NEXT_PUBLIC_MONETAG_LEFT_SIDEBAR_ZONE_ID;
  
  // Supports left-top specific URL or falls back to the generic 300x250 URL
  const leftTopUrl = process.env.NEXT_PUBLIC_HILLTOP_LEFT_TOP_URL || process.env.NEXT_PUBLIC_HILLTOP_300X250_URL;
  const leftBottomUrl = process.env.NEXT_PUBLIC_HILLTOP_LEFT_BOTTOM_URL;

  if (!leftZoneId && !leftTopUrl && !leftBottomUrl) {
    return null; // Dynamically hides the sidebar to expand main matches grid when no ads are active
  }

  return (
    <aside className="hidden xl:block w-[300px] shrink-0 sticky top-20 h-[calc(100vh-120px)] self-start mt-6 z-20 space-y-4 overflow-y-auto overflow-x-hidden no-scrollbar pb-6">
      {/* Top Rectangle Banner Slot (300x250) */}
      {(leftTopUrl || leftZoneId) && (
        <div className="w-[300px] h-[250px] rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-950/40 backdrop-blur-md transition-all duration-300 hover:border-orange-500/20 shadow-lg relative flex items-center justify-center">
          {/* Ad Badge */}
          <span className="absolute top-2 right-2 bg-slate-950/80 text-[9px] text-slate-400 px-2 py-0.5 rounded border border-slate-800/80 tracking-wider font-sans select-none z-10">
            إعلان
          </span>
          <div className="w-full h-full flex items-center justify-center p-2">
            {leftTopUrl ? (
              <HilltopBanner url={leftTopUrl} width={300} height={250} />
            ) : (
              <MonetagBanner zoneId={leftZoneId} width={300} height={250} />
            )}
          </div>
        </div>
      )}

      {/* Bottom Skyscraper / Banner Slot (300x600 or 160x600) */}
      {(leftBottomUrl || leftZoneId) && (
        <div className="w-[300px] h-[600px] rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-950/40 backdrop-blur-md transition-all duration-300 hover:border-orange-500/20 shadow-lg relative flex items-center justify-center">
          {/* Ad Badge */}
          <span className="absolute top-2 right-2 bg-slate-950/80 text-[9px] text-slate-400 px-2 py-0.5 rounded border border-slate-800/80 tracking-wider font-sans select-none z-10">
            إعلان
          </span>
          <div className="w-full h-full relative flex items-center justify-center" style={{ overflow: "hidden" }}>
            {leftBottomUrl ? (
              <HilltopBanner url={leftBottomUrl} width={300} height={600} />
            ) : (
              <MonetagBanner
                zoneId={`${leftZoneId}_sky`}
                width={160}
                height={600}
                style={{
                  position: "absolute",
                  top: "0px",
                  left: "50%",
                  transform: "translateX(-50%) scale(1.6)",
                  transformOrigin: "top center",
                }}
              />
            )}
          </div>
        </div>
      )}
    </aside>
  );
}



