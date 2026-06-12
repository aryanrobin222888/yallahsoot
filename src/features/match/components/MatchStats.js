"use client";
import Link from "next/link";
import { getArabicName } from "@/features/schedule/utils/mappers";

function StatBar({ label, homeVal, awayVal, isPercentage = false }) {
  const h = parseFloat(homeVal) || 0;
  const a = parseFloat(awayVal) || 0;
  const total = h + a;
  
  let homePct = 50;
  let awayPct = 50;
  
  if (total > 0) {
    homePct = (h / total) * 100;
    awayPct = (a / total) * 100;
  } else if (h === 0 && a === 0) {
    homePct = 0;
    awayPct = 0;
  }

  const displayHome = isPercentage ? `${homeVal}%` : homeVal;
  const displayAway = isPercentage ? `${awayVal}%` : awayVal;

  return (
    <div className="py-3.5 border-b border-slate-800/40 last:border-0">
      {/* Values & Label */}
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-sm font-bold text-white tabular-nums">{displayHome}</span>
        <span className="text-xs text-slate-400 font-medium text-center">{label}</span>
        <span className="text-sm font-bold text-white tabular-nums">{displayAway}</span>
      </div>
      
      {/* Progress Bars */}
      <div className="flex gap-1 h-2 rounded-full overflow-hidden bg-slate-850">
        <div className="flex-1 flex justify-end">
          <div 
            className="bg-[#0aa674] h-full rounded-l-full transition-all duration-500 ease-out" 
            style={{ width: `${homePct}%` }}
          />
        </div>
        <div className="flex-1 flex justify-start">
          <div 
            className="bg-indigo-500 h-full rounded-r-full transition-all duration-500 ease-out" 
            style={{ width: `${awayPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function MatchStats({ stats, event }) {
  if (!stats || (!stats.home && !stats.away)) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-500 text-sm">
        إحصائيات المباراة غير متوفرة بعد
      </div>
    );
  }

  const home = event?.homeTeam;
  const away = event?.awayTeam;
  const hs = stats.home || {};
  const as = stats.away || {};

  const homeName = getArabicName(home?.shortName || home?.name || "الذهاب", home?.fieldTranslations);
  const awayName = getArabicName(away?.shortName || away?.name || "الإياب", away?.fieldTranslations);

  // Accurate passes format if available
  const formatPasses = (passes, accurate) => {
    if (!passes && !accurate) return "0";
    if (!passes) return "-";
    const pct = passes ? ((accurate / passes) * 100).toFixed(0) : 0;
    return `${accurate}/${passes} (${pct}%)`;
  };

  return (
    <div className="px-4 py-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          {home && (
            <Link href={`/team/${home.slug || "team"}/${home.id}`}>
              <img
                src={`/api/sofascore/team/${home.id}/image`}
                alt={homeName}
                className="w-7 h-7 object-contain hover:scale-110 transition-transform"
                onError={(e) => { e.target.style.display = "none"; }}
              />
            </Link>
          )}
          <span className="text-sm font-bold text-white">{homeName}</span>
        </div>
        <h3 className="text-sm font-bold text-[#0aa674]">إحصائيات المباراة</h3>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white">{awayName}</span>
          {away && (
            <Link href={`/team/${away.slug || "team"}/${away.id}`}>
              <img
                src={`/api/sofascore/team/${away.id}/image`}
                alt={awayName}
                className="w-7 h-7 object-contain hover:scale-110 transition-transform"
                onError={(e) => { e.target.style.display = "none"; }}
              />
            </Link>
          )}
        </div>
      </div>

      {/* Stats container */}
      <div className="bg-slate-900/40 border border-slate-800/40 rounded-xl px-4 py-2">
        <StatBar label="الاستحواذ على الكرة" homeVal={hs.possession || 0} awayVal={as.possession || 0} isPercentage={true} />
        <StatBar label="إجمالي التسديدات" homeVal={hs.totalShots || 0} awayVal={as.totalShots || 0} />
        <StatBar label="التسديدات على المرمى" homeVal={hs.shotsOnGoal || 0} awayVal={as.shotsOnGoal || 0} />
        <StatBar label="التسديدات خارج المرمى" homeVal={hs.shotsOffGoal || 0} awayVal={as.shotsOffGoal || 0} />
        <StatBar label="التمريرات" homeVal={formatPasses(hs.passes, hs.accuratePasses)} homePctVal={hs.possession} awayVal={formatPasses(as.passes, as.accuratePasses)} />
        <StatBar label="الضربات الركنية" homeVal={hs.corners || 0} awayVal={as.corners || 0} />
        <StatBar label="التسلل" homeVal={hs.offsides || 0} awayVal={as.offsides || 0} />
        <StatBar label="الأخطاء" homeVal={hs.fouls || 0} awayVal={as.fouls || 0} />
        <StatBar label="تصديا حارس المرمى" homeVal={hs.saves || 0} awayVal={as.saves || 0} />
        <StatBar label="الكروت الصفراء" homeVal={hs.yellowCards || 0} awayVal={as.yellowCards || 0} />
        <StatBar label="الكروت الحمراء" homeVal={hs.redCards || 0} awayVal={as.redCards || 0} />
      </div>
    </div>
  );
}
