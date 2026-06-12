import { Trophy, Target, Gauge, Flag, Star } from "lucide-react";
import Link from "next/link";
import { fetchFromSofaScore } from "@/lib/sofascore";
import { getArabicName } from "@/features/schedule/utils/mappers";

export const metadata = { title: "إحصائيات كأس العالم 2026 | يلا شوت" };
export const dynamic = "force-dynamic";

async function getStats() {
  try {
    const { data } = await fetchFromSofaScore(
      "https://api.sofascore.com/api/v1/unique-tournament/16/season/58210/statistics?limit=20&order=-goals&accumulation=total&group=summary"
    );
    return data?.results || [];
  } catch (err) {
    console.error("[World Cup Stats Page] Error fetching stats:", err.message);
    return [];
  }
}

export default async function StatsPage() {
  const scorers = await getStats();

  return (
    <div className="w-full min-h-screen bg-[#020617] overflow-hidden text-slate-100">
      
      {/* ── Page Hero ── */}
      <div className="relative w-full overflow-hidden"
           style={{ background: "linear-gradient(180deg, rgba(245,158,11,0.06) 0%, transparent 100%)" }}>

        {/* Grid texture */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
             style={{ backgroundImage: "linear-gradient(rgba(245,158,11,1) 1px, transparent 1px), linear-gradient(90deg, rgba(245,158,11,1) 1px, transparent 1px)", backgroundSize: "50px 50px" }}/>

        {/* Top center glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] rounded-full opacity-30 pointer-events-none"
             style={{ background: "radial-gradient(ellipse, rgba(245,158,11,0.3) 0%, transparent 70%)" }}/>

        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 pt-14 pb-10">
          <p className="text-xs font-bold text-slate-600 mb-4 flex items-center gap-2" dir="rtl">
            <Link href="/world-cup" className="hover:text-slate-400">كأس العالم 2026</Link>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
            <span className="text-slate-400">الإحصائيات والأرقام</span>
          </p>

          <h1 className="text-3xl md:text-5xl font-black text-white mb-3 tracking-tight" dir="rtl">
            مركز{" "}
            <span style={{
              background: "linear-gradient(135deg, #fbbf24, #f59e0b)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent"
            }}>
              الإحصائيات الشامل
            </span>
          </h1>
          <p className="text-sm text-slate-500 max-w-xl" dir="rtl">
            الهدافون والممررون المتميزون في المونديال يُحدّثون هنا لحظة بلحظة.
          </p>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
             style={{ background: "linear-gradient(to bottom, transparent, #020617)" }}/>
      </div>

      {/* ── Content ── */}
      <div className="max-w-4xl mx-auto px-4 md:px-8 pb-32 mt-6" dir="rtl">
        
        {scorers.length === 0 ? (
          /* Waiting State Card */
          <div className="w-full relative overflow-hidden rounded-[2rem] p-10 md:p-16 flex flex-col items-center justify-center text-center shadow-2xl"
               style={{ background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.05)" }}>
               
               <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent pointer-events-none"/>
               
               <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 relative"
                    style={{ background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)" }}>
                 <div className="absolute inset-0 bg-amber-400/20 rounded-full animate-ping"/>
                 <Gauge className="w-8 h-8 text-amber-500" />
               </div>

               <h2 className="text-2xl md:text-3xl font-black text-white mb-4">في انتظار انطلاق المونديال</h2>
               <p className="text-slate-400 max-w-lg mb-10 leading-relaxed">
                 تُفعّل هذه الصفحة تلقائياً مع أول صافرة للمباراة الافتتاحية. سنعرض لك هنا سباق الهدافين، صناع اللعب، الإحصائيات الفردية والجماعية.
               </p>

               <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-3xl">
                  {[
                    { l: "الهدّافين", i: Trophy },
                    { l: "صناعة اللعب", i: Target },
                    { l: "البطاقات", i: Flag },
                    { l: "رجل المباراة", i: Star },
                  ].map((item, idx) => {
                    const Icon = item.i;
                    return (
                      <div key={idx} className="flex flex-col items-center gap-3 p-4 rounded-xl border border-white/5 bg-black/20">
                        <Icon className="w-6 h-6 text-slate-600" />
                        <span className="text-xs font-bold text-slate-500">{item.l}</span>
                      </div>
                    )
                  })}
               </div>
          </div>
        ) : (
          /* Real Data List */
          <div className="rounded-2xl border border-white/5 bg-slate-950/60 overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5 bg-white/[0.02]">
              <Trophy className="w-6 h-6 text-amber-400" />
              <h2 className="text-lg font-black text-white">ترتيب هدافي كأس العالم 2026</h2>
            </div>

            <div className="divide-y divide-white/5">
              {scorers.map((entry, idx) => {
                const player = entry.player;
                const team = entry.team;
                const goals = entry.goals ?? 0;
                const assists = entry.assists ?? 0;
                const maxGoals = scorers[0]?.goals ?? 1;
                const barWidth = maxGoals > 0 ? Math.round((goals / maxGoals) * 100) : 0;

                return (
                  <div key={player?.id ?? idx} className="px-6 py-4 hover:bg-white/[0.02] transition-colors duration-150 flex flex-col gap-3">
                    <div className="flex items-center gap-4">
                      {/* Rank */}
                      <span className={`shrink-0 w-6 text-center tabular-nums text-sm font-black ${
                        idx === 0 ? "text-amber-400 text-base" : idx === 1 ? "text-slate-300" : idx === 2 ? "text-amber-700" : "text-slate-500"
                      }`}>
                        {idx + 1}
                      </span>

                      {/* Photo */}
                      <div className="relative w-12 h-12 rounded-full overflow-hidden border border-white/10 shrink-0 bg-slate-900">
                        <img 
                          src={`/api/sofascore/player/${player?.id}/image`}
                          alt={player?.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>

                      {/* Name + Team */}
                      <div className="flex-1 min-w-0">
                        <span className="font-black text-sm md:text-base text-white block truncate">
                          {getArabicName(player?.name, player?.fieldTranslations)}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <img 
                            src={`/api/sofascore/team/${team?.id}/image`}
                            alt={team?.name}
                            className="w-4 h-4 object-contain"
                            loading="lazy"
                          />
                          <Link 
                            href={team?.id ? `/team/${team.slug || "team"}/${team.id}` : "#"}
                            className="text-xs text-slate-400 font-bold hover:text-amber-400 transition-colors"
                          >
                            {getArabicName(team?.name, team?.fieldTranslations)}
                          </Link>
                        </div>
                      </div>

                      {/* Goals Details */}
                      <div className="shrink-0 flex items-center gap-6">
                        {assists > 0 && (
                          <div className="text-center">
                            <span className="text-sm font-black text-amber-500 tabular-nums">{assists}</span>
                            <span className="text-[10px] text-slate-500 block">تمريرة حاسمة</span>
                          </div>
                        )}
                        <div className="text-center">
                          <span className="text-xl font-black text-emerald-400 tabular-nums">{goals}</span>
                          <span className="text-[10px] text-slate-500 block">أهداف</span>
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-1 bg-white/[0.04] rounded-full overflow-hidden mr-16">
                      <div 
                        className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full transition-all duration-1000"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
