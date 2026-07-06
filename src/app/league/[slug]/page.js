import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { getTournamentBySlug } from "@/lib/tournamentConfig";
import { fetchFromApiFootball } from "@/lib/apiFootball";
import { translateNameToArabic } from "@/lib/dbTranslations";
import LeagueHeader from "@/features/league/components/LeagueHeader";
import StandingsTable from "@/features/league/components/StandingsTable";
import TopScorers from "@/features/league/components/TopScorers";
import MatchCenter from "@/features/league/components/MatchCenter";
import LeagueSEOContent from "@/features/league/components/LeagueSEOContent";
import Footer from "@/features/schedule/components/Footer";
import Logo from "@/components/ui/Logo";
import { ArrowLeft } from "lucide-react";

// ISR: revalidate every 5 minutes
export const revalidate = 300;

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const tournament = getTournamentBySlug(slug);
  if (!tournament) return { title: "الدوري غير موجود | يلا شوت" };

  const title = `${tournament.nameAr} 2025/26 — الترتيب والنتائج والهدافين | يلا شوت`;
  const description = `تابع جدول ترتيب ${tournament.nameAr} موسم 2025/26 مع نتائج المباريات الأخيرة والهدافين. ${tournament.nameAr} بث مباشر على يلا شوت Yallashoot.`;

  return {
    title,
    description,
    keywords: [
      tournament.nameAr,
      tournament.name,
      `ترتيب ${tournament.nameAr}`,
      `نتائج ${tournament.nameAr}`,
      `هدافو ${tournament.nameAr}`,
      "يلا شوت",
      "Yallashoot",
    ],
    alternates: {
      canonical: `https://www.yellashoots.com/league/${slug}`,
    },
    openGraph: {
      title,
      description,
      url: `https://www.yellashoots.com/league/${slug}`,
      siteName: "يلا شوت - Yalla Shoot",
      locale: "ar_AR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

// ─── League Mapping ───────────────────────────────────────────────────────────
const LEAGUE_MAPPING = {
  "16": { apiFootballId: 1, season: 2026 },    // World Cup 2026
  "7": { apiFootballId: 2, season: 2025 },     // Champions League
  "17": { apiFootballId: 39, season: 2025 },   // Premier League
  "8": { apiFootballId: 140, season: 2025 },   // La Liga
  "35": { apiFootballId: 78, season: 2025 },   // Bundesliga
  "23": { apiFootballId: 135, season: 2025 },  // Serie A
  "34": { apiFootballId: 61, season: 2025 },   // Ligue 1
  "955": { apiFootballId: 307, season: 2025 }, // Saudi Pro League
  "808": { apiFootballId: 233, season: 2025 }, // Egypt Premier League
  "679": { apiFootballId: 3, season: 2025 },    // Europa League
  "200": { apiFootballId: 239, season: 2025 }, // Morocco Botola Pro
};

// ─── Data Fetching ─────────────────────────────────────────────────────────────

async function getLeagueData(tournament) {
  const mapInfo = LEAGUE_MAPPING[String(tournament.id)];
  if (!mapInfo) {
    return { standings: null, scorers: [], season: null };
  }

  const apiFootballId = mapInfo.apiFootballId;
  const seasonYear = mapInfo.season;

  try {
    const [standingsRes, scorersRes] = await Promise.all([
      fetchFromApiFootball("standings", { league: apiFootballId, season: seasonYear }),
      fetchFromApiFootball("players/topscorers", { league: apiFootballId, season: seasonYear }),
    ]);

    // Translate Standings
    const standingsGroupList = standingsRes?.response?.[0]?.league?.standings || [];
    const translatedStandings = await Promise.all(
      standingsGroupList.map(async (groupStandings, groupIdx) => {
        const groupName = groupStandings[0]?.group || `Group ${groupIdx + 1}`;
        
        const rows = await Promise.all(
          groupStandings.map(async (row) => {
            let promotionText = "";
            const desc = (row.description || "").toLowerCase();
            if (desc.includes("champions league")) {
              promotionText = "Champions League";
            } else if (desc.includes("europa league")) {
              promotionText = "Europa League";
            } else if (desc.includes("conference league")) {
              promotionText = "Conference League";
            } else if (desc.includes("relegation")) {
              promotionText = "Relegation";
            }

            const arabicName = await translateNameToArabic(row.team?.name);

            return {
              rank: row.rank,
              team: {
                id: row.team?.id,
                name: row.team?.name,
                nameAr: arabicName,
                logo: row.team?.logo,
              },
              played: row.all?.played || 0,
              win: row.all?.win || 0,
              draw: row.all?.draw || 0,
              lose: row.all?.lose || 0,
              goalsFor: row.all?.goals?.for || 0,
              goalsAgainst: row.all?.goals?.against || 0,
              goalsDiff: row.goalsDiff ?? 0,
              points: row.points || 0,
              form: row.form || "",
              promotion: promotionText ? { text: promotionText } : null,
            };
          })
        );

        return {
          name: groupName,
          rows: rows,
        };
      })
    );

    // Translate Scorers
    const scorersList = scorersRes?.response || [];
    const translatedScorers = await Promise.all(
      scorersList.map(async (item) => {
        const playerArabic = await translateNameToArabic(item.player?.name);
        const teamArabic = await translateNameToArabic(item.statistics?.[0]?.team?.name);
        
        return {
          player: {
            id: item.player?.id,
            name: item.player?.name,
            nameAr: playerArabic,
            photo: item.player?.photo,
          },
          team: {
            id: item.statistics?.[0]?.team?.id,
            name: item.statistics?.[0]?.team?.name,
            nameAr: teamArabic,
            logo: item.statistics?.[0]?.team?.logo,
          },
          goals: item.statistics?.[0]?.goals?.total || 0,
          assists: item.statistics?.[0]?.goals?.assists || 0,
          matches: item.statistics?.[0]?.games?.appearences || 0,
        };
      })
    );

    const season = { year: seasonYear, name: `${seasonYear}/${seasonYear + 1}` };

    return { standings: translatedStandings, scorers: translatedScorers, season };
  } catch (err) {
    console.error("Failed to fetch league data from API-Football:", err.message);
    return { standings: null, scorers: [], season: null };
  }
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function LeaguePage({ params }) {
  const { slug } = await params;
  const tournament = getTournamentBySlug(slug);
  if (!tournament) notFound();

  const { standings, scorers, season } = await getLeagueData(tournament);

  // JSON-LD: FAQPage (from tournament seo.faq)
  const faqItems = tournament.seo?.faq ?? [];
  const faqJsonLd = faqItems.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  } : null;

  // JSON-LD: BreadcrumbList
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "الرئيسية",
        item: "https://www.yellashoots.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: tournament.nameAr,
        item: `https://www.yellashoots.com/league/${slug}`,
      },
    ],
  };

  // JSON-LD: SportsOrganization (the league itself)
  const sportsOrgLd = {
    "@context": "https://schema.org",
    "@type": "SportsOrganization",
    name: tournament.name,
    alternateName: tournament.nameAr,
    url: `https://www.yellashoots.com/league/${slug}`,
    sport: "Football",
    location: {
      "@type": "Place",
      name: tournament.country,
    },
  };

  return (
    <div
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col"
      dir="rtl"
    >
      {/* ── JSON-LD ── */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(sportsOrgLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}

      {/* ── Header ── */}
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Logo />
          </Link>
          <nav>
            <Link
              href="/"
              className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-[#0aa674] transition-colors font-medium"
            >
              جدول المباريات
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </nav>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8 flex-1 w-full">
        {/* League Header */}
        <LeagueHeader tournament={tournament} season={season} />

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6">
          {/* Left: Standings */}
          <div>
            <h2 className="text-base font-bold text-white mb-3 flex items-center gap-2">
              <span className="w-1 h-5 bg-[#0aa674] rounded-full inline-block" />
              جدول الترتيب
            </h2>
            <StandingsTable standings={standings} />

            {/* No data fallback */}
            {!standings && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-500 text-sm mt-2">
                <p>بيانات الترتيب غير متاحة حالياً، يرجى المحاولة لاحقاً.</p>
              </div>
            )}
          </div>

          {/* Right Sidebar: Top Scorers + Match Center */}
          <div className="space-y-5">
            {/* Top Scorers */}
            <TopScorers scorers={scorers} />

            {/* Match Center (client component, loads via useEffect) */}
            <Suspense fallback={
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 h-64 animate-pulse" />
            }>
              <MatchCenter tournamentId={tournament.id} seasonId={tournament.seasonId} />
            </Suspense>
          </div>
        </div>

        {/* SEO Content + FAQ */}
        <LeagueSEOContent tournament={tournament} />
      </main>

      <Footer />
    </div>
  );
}
