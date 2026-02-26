// ============================================================
// LANDING PAGE (/) - ALL RELEVANT CODE
// Yalashout v2
// ============================================================

// ============================================================
// 1. TYPES — src/features/schedule/types/index.ts
// ============================================================

/*
export interface Match {
    id: string;
    status: string;
    time: string;
    league: string;
    tournamentId?: number;
    channel: string;
    commentator: string;
    home: { id?: string | number; name: string; logo: string; score: number | null };
    away: { id?: string | number; name: string; logo: string; score: number | null };
    tournament?: any;
    roundInfo?: any;
    customId?: string;
    season?: any;
    streamUrl?: string;
    slug?: string;
}

export interface Competition {
    info: {
        name: string;
        category: { name: string; fieldTranslations?: any };
        uniqueTournament?: {
            id: number;
            name?: string;
            logo?: string;
            category?: { name: string; fieldTranslations?: any };
            fieldTranslations?: any;
        };
        fieldTranslations?: any;
    };
    matches: Match[];
}
*/

// ============================================================
// 2. UTILS — src/features/schedule/utils/mappers.ts
// ============================================================

/*
import { Match } from "../types";

export function getArabicName(original, translations) {
  return translations?.nameTranslation?.ar || original;
}

export const mapEventToMatch = (event, league, tournamentId, tournament) => {
  // If it's already a Match object
  if (event.home && event.home.name) return event;

  const isLive = event.status.type === 'inprogress';
  const isFinished = event.status.type === 'finished';

  let status = "COMING_SOON";
  if (isLive) status = "LIVE";
  else if (isFinished) status = "ENDED";
  else if (event.status.type === 'postponed') status = "postponed";
  else if (event.status.type === 'canceled') status = "canceled";

  return {
    id: event.id?.toString() || Math.random().toString(),
    status,
    time: new Date(event.startTimestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
    league,
    tournamentId,
    channel: "غير محدد",
    commentator: "غير محدد",
    home: {
      name: getArabicName(event.homeTeam.name, event.homeTeam.fieldTranslations),
      logo: event.homeTeam.logo || "",
      score: event.homeScore?.display ?? null,
      id: event.homeTeam.id,
    },
    away: {
      name: getArabicName(event.awayTeam.name, event.awayTeam.fieldTranslations),
      logo: event.awayTeam.logo || "",
      score: event.awayScore?.display ?? null,
      id: event.awayTeam.id,
    },
    tournament: tournament || event.tournament,
    roundInfo: event.roundInfo,
    customId: event.customId,
    season: event.season,
    slug: event.slug,
  };
};
*/

// ============================================================
// 3. QUERY PROVIDER — src/providers/QueryProvider.tsx
// ============================================================

/*
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

export default function QueryProvider({ children }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute
        retry: 1,
      },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
*/

// ============================================================
// 4. DATA HOOK — src/features/schedule/api/useMatches.ts
// ============================================================

/*
"use client";

import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { format } from "date-fns";

export const useMatches = (date) => {
  return useQuery({
    queryKey: ['matches', format(date, 'yyyy-MM-dd')],
    queryFn: async () => {
      const formattedDate = format(date, 'yyyy-MM-dd');
      const response = await axios.get(`/api/admin/live-matches?date=${formattedDate}`);
      
      if (!response.data || !response.data.matches) {
          return [];
      }

      // Group flat matches by uniqueTournament ID (or fallback to name)
      const matchesByTournament = response.data.matches.reduce((acc, match) => {
         // CASE A: Raw Match Data
         if (match.tournament) {
             const tournament = match.tournament;
             const uniqueTournament = tournament.uniqueTournament;
             const key = uniqueTournament ? uniqueTournament.id : tournament.id;

             if (!acc[key]) {
                 acc[key] = {
                     info: {
                         name: uniqueTournament ? uniqueTournament.name : tournament.name,
                         category: uniqueTournament ? uniqueTournament.category : tournament.category,
                         uniqueTournament: uniqueTournament,
                         fieldTranslations: uniqueTournament ? uniqueTournament.fieldTranslations : tournament.fieldTranslations
                     },
                     matches: []
                 };
             }
             acc[key].matches.push(match);
             return acc;
         }
         
         // CASE B: Saved Match Data
         if (match.league) {
             const key = match.tournamentId || match.league;
             
             if (!acc[key]) {
                 acc[key] = {
                     info: {
                         name: match.league,
                         category: { name: "Live Selection" },
                         uniqueTournament: match.tournamentId ? { id: match.tournamentId } : undefined,
                         fieldTranslations: undefined
                     },
                     matches: []
                 };
             }
             acc[key].matches.push(match);
             return acc;
         }

         return acc;
     }, {});

     return Object.values(matchesByTournament);
    },
    staleTime: 60 * 1000,
  });
};
*/

// ============================================================
// 5. MATCH ROW COMPONENT — src/features/schedule/components/MatchRow.tsx
// ============================================================

/*
"use client";
import { motion } from "framer-motion";
import { Tv, Mic, Flame } from "lucide-react";
import Link from "next/link";

export default function MatchRow({ match, index, isSelected, onClick, tournamentLogo }) {
  const isLive = match.status === "LIVE";

    const content = (
      <>
      {/- Hover Gradient Effect -/}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />

      {/- Grid Layout (3 Columns) -/}
      <div className="relative z-10 grid grid-cols-12 items-center gap-2">
        
        {/- 1. Right Side (Home Team) - 4 Cols -/}
        <div className="col-span-4 flex items-center justify-start gap-3 md:gap-4">
          <div className="relative w-12 h-12 md:w-14 md:h-14">
             <div className="w-full h-full rounded-full flex items-center justify-center text-[10px] text-gray-500">
                <img 
                    src={`${match.home.logo}`} 
                    alt={match.home.name}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                        const target = e.target;
                        target.style.display='none';
                        target.parentElement.innerHTML = 'Logo';
                    }}
                 />
             </div>
          </div>
          <span className="text-white font-bold text-sm md:text-lg text-left hidden md:block">
            {match.home.name}
          </span>
        </div>

        {/- 2. Center (Score & Info) - 4 Cols -/}
        <div className="col-span-4 flex flex-col items-center justify-center text-center">
          
          {/- Time / Score -/}
          <div className="mb-2">
            {isLive || match.status === "ENDED" ? (
              <div className="flex items-center gap-4 text-3xl md:text-4xl font-black font-mono text-white tracking-widest">
                <span>{match.home.score}</span>
                <span className="text-gray-600 text-xl">-</span>
                <span>{match.away.score}</span>
              </div>
            ) : (
              <div className="text-2xl md:text-3xl font-bold text-white font-mono">
                {match.time}
              </div>
            )}
          </div>

          {/- Status Badge -/}
          <div className="mb-2">
            {isLive ? (
                <span className="flex items-center gap-1 bg-red-500 text-white text-[10px] md:text-xs px-3 py-1 rounded-full font-bold animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                 مباشر <Flame className="w-3 h-3 fill-white" />
              </span>
            ) : match.status === "COMING_SOON" ? (
              <span className="bg-green-600/20 text-green-400 border border-green-600/50 text-[10px] px-2 py-0.5 rounded">
                بعد قليل
              </span>
            ) : match.status === "postponed" ? (
                <span className="bg-orange-600/20 text-orange-400 border border-orange-600/50 text-[10px] px-2 py-0.5 rounded">
                    مؤجل
                </span>
            ) : match.status === "canceled" ? (
                <span className="bg-red-600/20 text-red-400 border border-red-600/50 text-[10px] px-2 py-0.5 rounded">
                    ملغاة
                </span>
            ) : (
              <span className="text-gray-500 text-[10px]">انتهت</span>
            )}
          </div>

          {/- Meta Info (League & Channel) -/}
          <div className="hidden md:flex gap-3 text-[10px] text-gray-400">
             <span className="flex items-center gap-1"><Tv className="w-3 h-3" /> {match.channel}</span>
             <span className="text-gray-600">|</span>
             <span className="flex items-center gap-1">
                 {match.tournamentId ? (
                     <img 
                         src={`${tournamentLogo}`}
                         alt={match.league}
                         className="w-4 h-4 object-contain"
                         onError={(e) => {
                             e.currentTarget.style.display = 'none';
                             e.currentTarget.parentElement?.insertAdjacentHTML('beforeend', '🏆');
                         }}
                     />
                 ) : (
                     '🏆'
                 )}
                 {match.league}
             </span>
          </div>

        </div>

        {/- 3. Left Side (Away Team) - 4 Cols -/}
        <div className="col-span-4 flex items-center justify-end gap-3 md:gap-4">
          <span className="text-white font-bold text-sm md:text-lg text-right hidden md:block">
            {match.away.name}
          </span>
          <div className="relative w-12 h-12 md:w-14 md:h-14">
             <div className="w-full h-full rounded-full flex items-center justify-center text-[10px] text-gray-500">
                <img 
                    src={`${match.away.logo}`} 
                    alt={match.away.name}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                        const target = e.target;
                        target.style.display='none';
                        target.parentElement.innerHTML = 'Logo';
                    }}
                 />
             </div>
          </div>
        </div>

      </div>
      
      {/- Mobile Meta Info -/}
      <div className="md:hidden mt-3 pt-3 border-t border-white/5 flex justify-between text-[10px] text-gray-400">
        <span>🏆 {match.league}</span>
        <span className="flex items-center gap-1"><Mic className="w-3 h-3" /> {match.commentator}</span>
      </div>
      </>
    );

    const containerClasses = `group relative backdrop-blur-md border rounded-2xl p-4 mb-4 transition-all overflow-hidden cursor-pointer
        ${isSelected 
          ? "bg-blue-900/40 border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.2)]" 
          : "bg-slate-800/40 border-white/5 hover:border-blue-500/50 hover:shadow-[0_0_30px_rgba(59,130,246,0.1)]"
        }
      `;

    if (onClick) {
        return (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={onClick}
              className={containerClasses}
            >
                {content}
            </motion.div>
        )
    }

    return (
        <Link 
            href={match.slug ? `/${match.slug}` : '#'}
            className="block"
        >
            <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={containerClasses}
            >
                {content}
            </motion.div>
        </Link>
    );
}
*/

// ============================================================
// 6. COMPETITION GROUP COMPONENT — src/features/schedule/components/CompetitionGroup.tsx
// ============================================================

/*
import { motion } from "framer-motion";
import { Trophy } from "lucide-react";
import MatchRow from "./MatchRow";
import { getArabicName, mapEventToMatch } from "../utils/mappers";

export default function CompetitionGroup({ competition, index }) {
    const compName = getArabicName(competition.info.name, competition.info.fieldTranslations);
    const categoryName = getArabicName(competition.info.category.name, competition.info.uniqueTournament?.category?.fieldTranslations || competition.info.category.fieldTranslations);

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="mb-8"
        >
            <div className="mb-4 flex items-center gap-3 border-r-4 border-blue-500 pr-4">
                {competition.info.uniqueTournament?.id ? (
                     <div className="w-12 h-12 rounded-full flex items-center justify-center overflow-hidden">
                       <img 
                            src={`${competition.info.uniqueTournament.logo}`}
                            alt={compName}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                                const target = e.target;
                                target.style.display = 'none';
                                target.parentElement?.classList.add('hidden');
                            }}
                        />
                         <Trophy className="h-5 w-5 text-blue-400 hidden" />
                     </div>
                ) : (
                    <Trophy className="h-5 w-5 text-blue-400" />
                )}
                <div>
                    <h2 className="text-xl font-bold text-white">{compName.split(/, Group|، المجموعة|، مجموعة/)[0]}</h2>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-widest">{categoryName}</p>
                </div>
            </div>

            <div>
                {competition.matches.map((event, idx) => {
                    const isAlreadyMatch = event.home && event.home.name;
                    const matchData = isAlreadyMatch ? event : mapEventToMatch(event, compName, competition.info.uniqueTournament?.id);
                    
                    return <MatchRow key={idx} match={matchData} index={idx} tournamentLogo={competition.info.uniqueTournament?.logo} />;
                })}
            </div>
        </motion.div>
    );
}
*/

// ============================================================
// 7. ROOT LAYOUT — src/app/layout.tsx
// ============================================================

/*
import "./globals.css";
import { Toaster } from 'sonner';
import QueryProvider from '@/providers/QueryProvider';

export const metadata = {
  title: "Yalashout v2",
  description: "Generated by create next app",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
          <QueryProvider>
              {/- Background Grid Pattern -/}
              <div className="fixed inset-0 z-0 opacity-20 pointer-events-none" 
                   style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #3b82f6 1px, transparent 0)', backgroundSize: '40px 40px' }}>
              </div>
                {children}
                <Toaster 
                    position="bottom-left" 
                    theme="dark" 
                    richColors 
                    closeButton 
                    toastOptions={{
                        style: {
                            background: 'rgba(30, 41, 59, 0.8)',
                            backdropFilter: 'blur(8px)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            color: '#fff',
                        },
                        className: 'schedule-toast',
                    }}
                />
          </QueryProvider>
      </body>
    </html>
  );
}
*/

// ============================================================
// 8. MAIN PAGE — src/app/page.tsx
// ============================================================

/*
'use client';

import { useState } from 'react';
import { format, addDays, subDays, startOfToday } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, Clock, Lock } from 'lucide-react';
import CompetitionGroup from '@/features/schedule/components/CompetitionGroup';
import { useMatches } from '@/features/schedule/api/useMatches';

export default function SchedulePage() {
  const [selectedDate, setSelectedDate] = useState(startOfToday());
  
  const { data: competitions, isLoading, error } = useMatches(selectedDate);

  const handlePrevDay = () => setSelectedDate(prev => subDays(prev, 1));
  const handleNextDay = () => setSelectedDate(prev => addDays(prev, 1));

  return (
    <div className="min-h-screen text-slate-200 font-sans selection:bg-blue-500/30" dir="rtl">
        <div className="relative z-10 max-w-5xl mx-auto px-4 py-8">
            {/- Header / Date Navigation -/}
            <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8 flex flex-col md:flex-row items-center justify-between gap-4"
            >
                <h1 className="text-3xl font-bold tracking-tight text-white">
                    جدول <span className="text-blue-500">المباريات</span>
                </h1>

                <div className="flex items-center gap-4 bg-slate-900/50 p-2 rounded-full border border-white/5 backdrop-blur-sm">
                    <button onClick={handleNextDay} className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white">
                        <ChevronRight className="h-5 w-5" />
                    </button>
                    
                    <div className="flex items-center gap-2 px-4 min-w-[140px] justify-center">
                        <Calendar className="h-4 w-4 text-blue-400" />
                        <span className="font-semibold text-white">{format(selectedDate, 'MMM dd, yyyy')}</span>
                    </div>

                    <button onClick={handlePrevDay} className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white">
                        <ChevronLeft className="h-5 w-5" />
                    </button>
                </div>
            </motion.div>

            {/- Content Area -/}
            <AnimatePresence mode='wait'>
                {isLoading ? (
                    <motion.div 
                        key="loading"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center justify-center py-20 gap-4"
                    >
                        <div className="h-10 w-10 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
                        <p className="text-slate-500 animate-pulse">جاري تحميل المباريات...</p>
                    </motion.div>
                ) : error ? (
                    <motion.div 
                        key="error"
                         initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center justify-center py-20 text-center gap-4"
                    >
                        <div className="p-4 bg-red-500/10 rounded-full text-red-500">
                             <Lock className="h-8 w-8" />
                        </div>
                        <h3 className="text-xl font-bold text-white">خطأ في التحميل</h3>
                        <p className="text-slate-400">فشل تحميل جدول المباريات.</p>
                    </motion.div>
                ) : !competitions || competitions.length === 0 ? (
                    <motion.div 
                        key="empty"
                         initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center justify-center py-20 text-center gap-4"
                    >
                         <div className="p-4 bg-slate-800/50 rounded-full text-slate-500">
                             <Clock className="h-8 w-8" />
                        </div>
                        <h3 className="text-xl font-bold text-white">لا توجد مباريات</h3>
                        <p className="text-slate-400">لا توجد مباريات مجدولة ليوم {format(selectedDate, 'MMMM do')}.</p>
                    </motion.div>
                ) : (
                    <motion.div 
                        key="content"
                         initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-2"
                    >
                        {competitions.map((comp, idx) => (
                            <CompetitionGroup key={idx} competition={comp} index={idx} />
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    </div>
  );
}
*/

// ============================================================
// 9. API ROUTE — src/app/api/admin/live-matches/route.ts
// ============================================================

/*
import { NextResponse } from 'next/server';
import connectDB from '@/lib/db';
import LiveMatch from '@/models/LiveMatch';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const { date, matches } = await req.json();

    if (!date || !matches) {
      return NextResponse.json({ error: 'Date and matches are required' }, { status: 400 });
    }

    await connectDB();

    const updatedLiveMatch = await LiveMatch.findOneAndUpdate(
      { date },
      { matches, updatedAt: new Date() },
      { upsert: true, new: true }
    );

    return NextResponse.json({ message: 'Matches saved successfully', data: updatedLiveMatch }, { status: 200 });

  } catch (error) {
    console.error('Error saving live matches:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');
  
    if (!date) {
      return NextResponse.json({ error: 'Date parameter is required (YYYY-MM-DD)' }, { status: 400 });
    }
  
    try {
      await connectDB();
      const liveMatches = await LiveMatch.findOne({ date }).lean();
  
      if (!liveMatches) {
        return NextResponse.json({ date, matches: [] });
      }
  
      return NextResponse.json(liveMatches);
  
    } catch (error) {
      console.error('Error fetching live matches:', error);
      return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
  }
*/

// ============================================================
// 10. GLOBAL CSS — src/app/globals.css
// ============================================================

/*
@import "tailwindcss";

@theme {
  --color-background: #0f172a;
  --color-surface: #1e293b;
  --color-primary: #3b82f6;
  --color-accent: #ef4444;
  --color-glass: rgba(30, 41, 59, 0.7);
  --color-nexus-900: #050505;
  --color-nexus-800: #0a0a0a;
  --color-nexus-accent: #3b82f6;

  --background-image-hero-gradient: radial-gradient(circle at center, #1e293b 0%, #0f172a 100%);
  --background-image-glow: conic-gradient(from 180deg at 50% 50%, #2a8af6 0deg, #a853ba 180deg, #e92a67 360deg);
  
  --shadow-neon: 0 0 20px rgba(59, 130, 246, 0.15);
  --shadow-neon-strong: 0 0 30px rgba(59, 130, 246, 0.4);
}

@theme inline {
  --color-background: var(--color-background);
  --color-surface: var(--color-surface);
  --color-primary: var(--color-primary);
  --color-accent: var(--color-accent);
  --color-glass: var(--color-glass);
  
  --color-nexus-900: var(--color-nexus-900);
  --color-nexus-800: var(--color-nexus-800);
  --color-nexus-accent: var(--color-nexus-accent);

  --background-image-hero-gradient: var(--background-image-hero-gradient);
  --background-image-glow: var(--background-image-glow);
  
  --shadow-neon: var(--shadow-neon);
  --shadow-neon-strong: var(--shadow-neon-strong);
}

:root {
  --background: #0f172a;
  --foreground: #ededed;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}

::selection {
  background-color: rgba(59, 130, 246, 0.7);
  color: #ffffff;
}

::-moz-selection {
  background-color: rgba(59, 130, 246, 0.7);
  color: #ffffff;
}
*/
