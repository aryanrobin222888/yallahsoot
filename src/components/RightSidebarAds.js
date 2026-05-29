import React from "react";
import MonetagBanner from "./MonetagBanner";
import HilltopBanner from "./HilltopBanner";

export default function RightSidebarAds() {
  const rightZoneId = process.env.NEXT_PUBLIC_MONETAG_RIGHT_SIDEBAR_ZONE_ID;
  
  // Supports right-top specific URL or falls back to the generic 300x250 URL
  const rightTopUrl = process.env.NEXT_PUBLIC_HILLTOP_RIGHT_TOP_URL || process.env.NEXT_PUBLIC_HILLTOP_300X250_URL;
  const rightBottomUrl = process.env.NEXT_PUBLIC_HILLTOP_RIGHT_BOTTOM_URL;

  if (!rightZoneId && !rightTopUrl && !rightBottomUrl) {
    return null; // Dynamically hides the sidebar to expand main matches grid when no ads are active
  }

  return (
    <aside className="hidden lg:block w-[300px] shrink-0 sticky top-20 h-[calc(100vh-120px)] self-start mt-6 z-20 space-y-4 overflow-y-auto overflow-x-hidden no-scrollbar pb-6">
      {/* Top Rectangle Banner Slot (300x250) */}
      {(rightTopUrl || rightZoneId) && (
        <div className="w-[300px] h-[250px] rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-950/40 backdrop-blur-md transition-all duration-300 hover:border-orange-500/20 shadow-lg relative flex items-center justify-center">
          {/* Ad Badge */}
          <span className="absolute top-2 right-2 bg-slate-950/80 text-[9px] text-slate-400 px-2 py-0.5 rounded border border-slate-800/80 tracking-wider font-sans select-none z-10">
            إعلان
          </span>
          <div className="w-full h-full flex items-center justify-center p-2">
            {rightTopUrl ? (
              <HilltopBanner url={rightTopUrl} width={300} height={250} />
            ) : (
              <MonetagBanner zoneId={rightZoneId ? `${rightZoneId}_rect` : null} width={300} height={250} />
            )}
          </div>
        </div>
      )}

      {/* Bottom Skyscraper / Banner Slot (300x600 or 160x600) */}
      {(rightBottomUrl || rightZoneId) && (
        <div className="w-[300px] h-[600px] rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-950/40 backdrop-blur-md transition-all duration-300 hover:border-orange-500/20 shadow-lg relative flex items-center justify-center">
          {/* Ad Badge */}
          <span className="absolute top-2 right-2 bg-slate-950/80 text-[9px] text-slate-400 px-2 py-0.5 rounded border border-slate-800/80 tracking-wider font-sans select-none z-10">
            إعلان
          </span>
          <div className="w-full h-full flex items-center justify-center p-2">
            {rightBottomUrl ? (
              <HilltopBanner url={rightBottomUrl} width={300} height={600} />
            ) : (
              <MonetagBanner
                zoneId={rightZoneId}
                width={300}
                height={600}
              />
            )}
          </div>
        </div>
      )}
    </aside>
  );
}


