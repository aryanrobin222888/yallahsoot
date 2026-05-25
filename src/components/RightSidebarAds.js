import React from "react";
import AdsterraBanner from "./AdsterraBanner";

export default function RightSidebarAds() {
  return (
    <aside className="hidden lg:block w-[300px] shrink-0 sticky top-20 h-[calc(100vh-120px)] self-start mt-6 z-20 space-y-4 overflow-y-auto overflow-x-hidden no-scrollbar pb-6">
      {/* Melbet Banner - Height 600px */}
      <div className="w-[300px] h-[600px] rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-950/40 backdrop-blur-md transition-all duration-300 hover:border-orange-500/30 shadow-lg relative">
        {/* Ad Badge */}
        <span className="absolute top-2 right-2 bg-slate-950/80 text-[9px] text-slate-400 px-2 py-0.5 rounded border border-slate-800/80 tracking-wider font-sans select-none z-10">
          إعلان
        </span>
        <a
          href="https://refpa3665.com/L?tag=d_5620219m_45415c_&site=5620219&ad=45415"
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full h-full relative"
        >
          <img
            src="/melbet-banner.gif"
            alt="Melbet Advertisement"
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.02]"
            loading="lazy"
          />
        </a>
      </div>

      {/* Adsterra Banner - Height 250px (300x250) */}
      <div className="w-[300px] h-[250px] rounded-2xl overflow-hidden border border-slate-800/80 bg-slate-950/40 backdrop-blur-md transition-all duration-300 hover:border-orange-500/30 shadow-lg relative flex items-center justify-center">
        {/* Ad Badge */}
        <span className="absolute top-2 right-2 bg-slate-950/80 text-[9px] text-slate-400 px-2 py-0.5 rounded border border-slate-800/80 tracking-wider font-sans select-none z-10">
          إعلان
        </span>
        <AdsterraBanner
          id="b42b32b7c708438f29325ade779f40f9"
          width={300}
          height={250}
        />
      </div>
    </aside>
  );
}
