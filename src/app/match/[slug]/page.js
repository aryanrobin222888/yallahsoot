import connectDB from "@/lib/db";
import LiveMatch from "@/models/LiveMatch";
import { notFound } from "next/navigation";
import Link from "next/link";
import Footer from "@/features/schedule/components/Footer";
import { Tv, Mic2, Trophy, CalendarClock, ArrowRight, ArrowLeft } from "lucide-react";
import Logo from "@/components/ui/Logo";
import TeamLogo from "@/components/ui/TeamLogo";
import { extractIdFromSlug } from "@/lib/matchSlug";

import { fetchSofaScoreEvents } from "@/lib/sofascore";
import { syncMatchWithSofaScore } from "@/lib/matchSync";
import { format } from "date-fns";
import MatchTabs from "@/features/match/components/MatchTabs";
import WatchButton from "@/features/match/components/WatchButton";

export const dynamic = "force-dynamic";

// ─── Data Fetching ────────────────────────────────────────────────────────────
async function getMatch(slug) {
  try {
    await connectDB();
    // Extract the numeric match ID from the end of the slug
    // e.g. "real-madrid-vs-getafe-14081819" → "14081819"
    const matchId = extractIdFromSlug(slug);
    const matchIdNum = Number(matchId);

    const query = isNaN(matchIdNum)
      ? { "matches.id": matchId }
      : { $or: [{ "matches.id": matchId }, { "matches.id": matchIdNum }] };

    const record = await LiveMatch.findOne(query).lean();
    if (!record) return null;

    let match = record.matches.find((m) => String(m.id) === String(matchId));
    if (!match) return null;

    // ====== MERGE SOFASCORE DATA (LIVE SYNC) ======
    try {
      const todayStr = record.date || format(new Date(), "yyyy-MM-dd");
      const sofaData = await fetchSofaScoreEvents(todayStr);
      const events = sofaData.events || [];
      const event = events.find((e) => e.id?.toString() === match.id?.toString());
      if (event) {
        syncMatchWithSofaScore(match, event);
      }
    } catch (err) {
      console.warn("Failed to fetch fresh sofascore data for match details:", err.message);
    }
    // ==============================================

    return JSON.parse(JSON.stringify(match));
  } catch (err) {
    console.error("Error fetching match:", err);
    return null;
  }
}

// ─── SEO Metadata ─────────────────────────────────────────────────────────────
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const match = await getMatch(slug);

  if (!match) {
    return { title: "المباراة غير موجودة | يلا شوت - Yallashoot" };
  }

  const home = match.home?.name || "الفريق الأول";
  const away = match.away?.name || "الفريق الثاني";
  const comp =
    match.tournament?.name ||
    match.tournament?.uniqueTournament?.name ||
    match.league ||
    "البطولة";
  const channel = match.channel || null;
  const matchTime = match.time || null;

  // ── Title: bilingual format captures both Arabic + Latin search intent ──
  const title = `${home} vs ${away} بث مباشر | يلا شوت الجديد - Yallashoot`;

  // ── Description: injects time + channel for keyword-rich snippet ──
  const timeStr = matchTime ? `الساعة ${matchTime}` : "اليوم";
  const channelStr = channel ? `على قناة ${channel}` : "عبر يلا شوت";
  const description = `شاهد مباراة ${home} ضد ${away} بث مباشر ${timeStr} ${channelStr} ضمن ${comp}. بث HD بدون تقطيع على يلا شوت Yallashoot — أسرع بث مباشر مجاني للمباريات.`;
  const ogDescription = `${home} ضد ${away} لايف ${timeStr} ${channelStr}. يلا شوت — بث مباشر HD بدون تقطيع.`;

  const images = [];
  if (match.home?.logo) images.push({ url: match.home.logo, alt: `شعار ${home} - بث مباشر مباراة اليوم عبر يلا شوت` });
  if (match.away?.logo) images.push({ url: match.away.logo, alt: `شعار ${away} - بث مباشر مباراة اليوم عبر يلا شوت` });
  if (images.length === 0)
    images.push({ url: "/og-image.jpg", width: 1200, height: 630, alt: "يلا شوت - بث مباشر" });

  return {
    title,
    description,
    keywords: [
      `${home} vs ${away}`,
      `${home} ضد ${away}`,
      `مباراة ${home} و${away} بث مباشر`,
      `بث مباشر ${comp}`,
      ...(channel ? [`${channel} بث مباشر`, channel] : []),
      "يلا شوت",
      "يلا شوت الجديد",
      "كورة لايف",
      "بث مباشر بدون تقطيع",
      "مباريات اليوم بث مباشر",
      "Yallashoot",
      "مشاهدة مباشرة HD",
    ],
    openGraph: {
      title,
      description: ogDescription,
      images,
      // video.other tells social crawlers this is a video stream page
      type: "video.other",
      siteName: "يلا شوت الجديد - Yallashoot",
      locale: "ar_SA",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: ogDescription,
      images: images.map((img) => img.url),
    },
    alternates: {
      canonical: `https://yalashout.com/match/${slug}`,
    },
    other: {
      "match-slug": slug,
    },
  };
}

// ─── Page Component ───────────────────────────────────────────────────────────
export default async function MatchPage({ params }) {
  const { slug } = await params;
  const match = await getMatch(slug);
  if (!match) notFound();

  const home = match.home?.name || "الفريق الأول";
  const away = match.away?.name || "الفريق الثاني";
  const comp =
    match.tournament?.name ||
    match.tournament?.uniqueTournament?.name ||
    match.league ||
    "البطولة";

  let isLive = match.status === "LIVE";
  let isFinished = ["ENDED", "finished", "FT", "AET", "PEN", "Match Finished"].includes(match.status) || match.status?.toLowerCase() === "ended";

  if (!isLive && !isFinished && (match.startTime || match.time)) {
    const now = new Date();
    let start = new Date(match.startTime);

    if (isNaN(start.getTime()) && match.time) {
      const dateStr = now.toISOString().split("T")[0];
      start = new Date(`${dateStr}T${match.time}:00`);
    }

    if (!isNaN(start.getTime())) {
      const duration = 120; // default duration in minutes
      const end = new Date(start.getTime() + duration * 60 * 1000);

      if (now >= start && now <= end) {
        isLive = true;
      } else if (now > end) {
        isFinished = true;
      }
    }
  }

  // ── Computed dates for schema ──
  const startDateISO = match.startTime
    ? new Date(match.startTime).toISOString()
    : (() => {
        if (match.time) {
          const today = new Date().toISOString().split("T")[0];
          return new Date(`${today}T${match.time}:00`).toISOString();
        }
        return new Date().toISOString();
      })();

  // endDate = startDate + 2 hours (standard football match duration)
  const endDateISO = new Date(
    new Date(startDateISO).getTime() + 120 * 60 * 1000
  ).toISOString();

  const venueName = match.venue || comp;

  // ── JSON-LD SportsEvent Schema ── (isLiveBroadcast triggers LIVE badge in SERP)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${home} vs ${away} بث مباشر | يلا شوت`,
    sport: "Football",
    url: `https://yalashout.com/match/${slug}`,
    startDate: startDateISO,
    endDate: endDateISO,
    eventStatus: isFinished
      ? "https://schema.org/EventPostponed"
      : isLive
      ? "https://schema.org/EventScheduled"
      : "https://schema.org/EventScheduled",
    organizer: {
      "@type": "Organization",
      name: "Yallashoot",
      url: "https://yalashout.com",
    },
    homeTeam: {
      "@type": "SportsTeam",
      name: home,
      ...(match.home?.logo && { logo: match.home.logo }),
    },
    awayTeam: {
      "@type": "SportsTeam",
      name: away,
      ...(match.away?.logo && { logo: match.away.logo }),
    },
    location: {
      "@type": "Place",
      name: venueName,
    },
    // BroadcastEvent with isLiveBroadcast flag — key for SERP LIVE badge
    ...(match.channel && {
      broadcastOfEvent: {
        "@type": "BroadcastEvent",
        broadcastDisplayName: match.channel,
        isLiveBroadcast: isLive,
        startDate: startDateISO,
        endDate: endDateISO,
        publishedOn: {
          "@type": "BroadcastService",
          name: match.channel,
        },
      },
    }),
    // Score if available
    ...(isLive || isFinished
      ? {
          subEvent: [
            {
              "@type": "SportsEvent",
              name: `Score: ${match.home?.score ?? 0} - ${match.away?.score ?? 0}`,
            },
          ],
        }
      : {}),
  };

  // ── JSON-LD VideoObject Schema ── (makes stream discoverable in Google Video)
  const videoObjectLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: `${home} vs ${away} بث مباشر — ${comp} | يلا شوت`,
    description: `شاهد مباراة ${home} ضد ${away} بث مباشر${match.time ? ` الساعة ${match.time}` : ""} ضمن ${comp}${match.channel ? ` على قناة ${match.channel}` : ""}. بجودة HD بدون تقطيع على يلا شوت.`,
    thumbnailUrl: [
      match.home?.logo || "https://yalashout.com/og-image.jpg",
      match.away?.logo || "https://yalashout.com/og-image.jpg",
    ].filter(Boolean),
    uploadDate: startDateISO,
    duration: "PT2H",
    embedUrl: match.streamPageUrl || `https://yalashout.com/match/${slug}`,
    contentUrl: match.streamPageUrl || `https://yalashout.com/match/${slug}`,
    publication: {
      "@type": "BroadcastEvent",
      isLiveBroadcast: isLive,
      startDate: startDateISO,
      endDate: endDateISO,
    },
    publisher: {
      "@type": "Organization",
      name: "يلا شوت",
      logo: {
        "@type": "ImageObject",
        url: "https://yalashout.com/logo.png",
      },
    },
  };

  // ── JSON-LD BreadcrumbList Schema ──
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "الرئيسية",
        item: "https://yalashout.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: `بث مباشر مباراة ${home} و${away}`,
        item: `https://yalashout.com/match/${slug}`,
      },
    ],
  };

  // ── JSON-LD FAQPage Schema ──
  const matchFaqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `ما هي القناة الناقلة لمباراة ${home} و${away}؟`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `يمكنك مشاهدة مباراة ${home} ضد ${away} عبر قناة ${match.channel || "غير محدد"} أو عبر البث المباشر على يلا شوت.`,
        },
      },
      {
        "@type": "Question",
        name: `ما هو موعد مباراة ${home} و${away}؟`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `تنطلق مباراة ${home} ضد ${away} في تمام الساعة ${match.time || "—"} ضمن بطولة ${comp}.`,
        },
      },
      {
        "@type": "Question",
        name: `أين أشاهد مباراة ${home} و${away} بث مباشر؟`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `يمكنك متابعة مباراة ${home} ضد ${away} بث مباشر مجاناً عبر موقع يلا شوت yalashout.com بجودة عالية HD بدون تقطيع.`,
        },
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col transition-colors duration-300" dir="rtl">
      {/* ── JSON-LD Schemas ── */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoObjectLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(matchFaqJsonLd) }}
      />

      {/* ── Header ── */}
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <Logo />
          </Link>
          <nav>
            <Link
              href="/"
              className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-[#0aa674] transition-colors font-medium"
            >
              الجدول الكامل
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </nav>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="max-w-4xl mx-auto px-4 md:px-6 py-8 flex-1 w-full space-y-6">

        {/* ── Tournament breadcrumb ── */}
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Trophy className="w-3.5 h-3.5" />
          <span className="font-semibold text-white">{comp}</span>
          {match.roundInfo?.round && (
            <>
              <span>·</span>
              <span className="text-white">الجولة {match.roundInfo.round}</span>
            </>
          )}
        </div>

        {/* ── H1 + Status ── */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl md:text-3xl font-bold text-[#0aa674]">
            بث مباشر مباراة {home} و{away}
          </h1>
          {isLive && (
            <span className="inline-flex items-center gap-1.5 bg-red-900/30 text-red-400 text-xs font-bold px-3 py-1 rounded-full border border-red-900/50 animate-pulse">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
              مباشر الآن
            </span>
          )}
          {isFinished && (
            <span className="inline-flex items-center gap-1.5 bg-slate-800 text-slate-400 text-xs font-bold px-3 py-1 rounded-full border border-slate-700">
              انتهت المباراة
            </span>
          )}
          {!isLive && !isFinished && match.time && (
            <span className="inline-flex items-center gap-1.5 bg-[#0aa674]/10 text-[#0aa674] text-xs font-bold px-3 py-1 rounded-full border border-[#0aa674]/30">
              <CalendarClock className="w-3.5 h-3.5" />
              {match.time}
            </span>
          )}
        </div>

        {/* ── Score Card ── */}
        <div className="bg-[#1e293b] rounded-2xl border border-slate-800 shadow-sm p-6 md:p-8 transition-colors duration-300">
          <div className="flex items-center justify-between gap-4">
            {/* Home */}
            <div className="flex flex-col items-center gap-3 flex-1">
              <div className="relative w-16 h-16 md:w-20 md:h-20 bg-slate-800 rounded-full border border-slate-700 p-2 shadow-sm overflow-hidden flex items-center justify-center">
                <TeamLogo
                  src={match.home?.logo}
                  alt={`شعار ${home} - بث مباشر مباراة اليوم عبر يلا شوت`}
                  size={80}
                  className="w-full h-full p-2"
                />
              </div>
              <span className="font-bold text-sm md:text-base text-center text-white">{home}</span>
            </div>

            {/* Score / VS */}
            <div className="flex flex-col items-center gap-1 shrink-0">
              {isLive || isFinished ? (
                <div className="flex items-center gap-3">
                  <span className="text-4xl font-black text-white">{match.home?.score ?? 0}</span>
                  <span className="text-2xl text-slate-400">-</span>
                  <span className="text-4xl font-black text-white">{match.away?.score ?? 0}</span>
                </div>
              ) : (
                <span className="text-3xl font-black text-white">VS</span>
              )}
              <span className="text-xs text-slate-300 font-medium text-center px-2">
                {comp.length > 20 ? `${comp.substring(0, 15)}` : comp}
              </span>
            </div>

            {/* Away */}
            <div className="flex flex-col items-center gap-3 flex-1">
              <div className="relative w-16 h-16 md:w-20 md:h-20 bg-slate-800 rounded-full border border-slate-700 p-2 shadow-sm overflow-hidden flex items-center justify-center">
                <TeamLogo
                  src={match.away?.logo}
                  alt={`شعار ${away} - بث مباشر مباراة اليوم عبر يلا شوت`}
                  size={80}
                  className="w-full h-full p-2"
                />
              </div>
              <span className="font-bold text-sm md:text-base text-center text-white">{away}</span>
            </div>
          </div>
        </div>

        {/* ── Watch CTA ── */}
        <div className="w-full rounded-2xl overflow-hidden shadow-xl relative bg-[#0d1f2d] border border-[#0aa674]/20">
          {/* Animated background glow */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_#0aa67420_0%,_transparent_70%)] pointer-events-none" />

          <div className="aspect-video flex flex-col items-center justify-center gap-8 px-6 relative">

            {/* LIVE badge */}
            {isLive && (
              <div className="relative flex items-center justify-center">
                <span className="absolute w-20 h-20 rounded-full bg-red-500/20 animate-ping" />
                <span className="relative inline-flex items-center gap-2 bg-red-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg shadow-red-900/50">
                  <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                  LIVE
                </span>
              </div>
            )}

            {/* Ripple rings behind the button */}
            <div className="relative flex items-center justify-center">
              <span className="absolute w-40 h-40 rounded-full border border-[#0aa674]/10 animate-ping" style={{ animationDuration: "2.5s" }} />
              <span className="absolute w-56 h-56 rounded-full border border-[#0aa674]/5 animate-ping" style={{ animationDuration: "3.2s", animationDelay: "0.4s" }} />

              {/* CTA Button with Countdown */}
              <WatchButton
                streamPageUrl={match.streamPageUrl}
                isFinished={isFinished}
                isLive={isLive}
                matchTime={match.time}
                matchStartTime={match.startTime}
              />
            </div>
          </div>
        </div>

        {/* ── Match Tabs (Live Details / Lineups / Stats) ── */}
        <MatchTabs eventId={match.id} isLive={isLive} isFinished={isFinished} />

        {/* ── Match Details Card (بطاقة المباراة) ── */}
        <section aria-label="بطاقة المباراة" className="bg-[#1e293b] rounded-2xl border border-slate-800 overflow-hidden">
          <div className="px-5 py-3 bg-[#0aa674]/10 border-b border-slate-800">
            <h2 className="text-sm font-bold text-[#0aa674] flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              بطاقة المباراة {home} VS {away}
            </h2>
          </div>
          <div className="divide-y divide-slate-800">
            {[
              { label: "البطولة", value: comp },
              { label: "اسم القناة", value: match.channel || "غير معروف" },
              { label: "تاريخ المباراة", value: match.date 
                  ? new Date(match.date).toLocaleDateString("ar-EG-u-nu-latn", { year: "numeric", month: "long", day: "numeric" })
                  : new Date().toLocaleDateString("ar-EG-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }) },
              { label: "توقيت المباراة", value: match.time ? `${match.time} بتوقيت GMT+1` : "—" },
              { label: "المعلق", value: match.commentator || "غير معروف" },
              { label: "نتيجة المباراة", value: (isLive || isFinished) ? `${home} ${match.home?.score ?? 0} - ${match.away?.score ?? 0} ${away}` : "لم تبدأ بعد" },
            ].map(({ label, value }) => (
              <div key={label} className="grid grid-cols-2 px-5 py-3 hover:bg-slate-800/40 transition-colors">
                <span className="font-semibold text-slate-400">{label}</span>
                <span className="text-white font-medium text-right">{value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── SEO Content Article (server-rendered, crawlable) ── */}
        <article
          className="space-y-6 leading-loose"
          style={{ direction: "rtl", textAlign: "right" }}
        >

          {/* Block 1 — Match intro + watch guide */}
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800/50 p-6 md:p-8">
            <h2 className="text-lg font-bold text-white mb-3 border-b border-slate-700 pb-2">
              شاهد الان مباراة {home} و{away} بث مباشر
            </h2>
            <p className="text-sm text-slate-300 mb-4">
              شاهد الان مباراة {home} و{away} بث مباشر يلا شوت | yalla shoot في {comp}{match.time ? ` في تمام الساعة ${match.time}` : ""}{match.channel ? ` عبر قناة ${match.channel}` : " عبر موقع يلا شوت"}.
            </p>

            <h3 className="text-base font-bold text-white mb-2 mt-4">
              معلومات عن مباراة {home} و{away} اليوم
            </h3>
            <p className="text-sm text-slate-300 mb-4">
              تنقل أحداث المباراة في الوطن العربي وعالميًا على قناة {match.channel || "البث المباشر"} ويتم استضافة المباراة في {match.venue || "الملعب الرسمي"}.
              يقوم المعلق الرياضي بالتعليق على مباراة {home} و{away}{match.commentator ? ` وهو المعلق ${match.commentator}` : ""} ومتابعة لحظة بلحظة ونتيجة المباراة عبر yalla shoot.
              يلا شوت تحديث مستمر لنتيجة المباراة فور صدورها.
            </p>

            <h3 className="text-base font-bold text-white mb-2 mt-4">
              كيفية مشاهدة المباريات على أفضل منصة رياضية
            </h3>
            <p className="text-sm text-slate-300 mb-4">
              هناك أكثر من طريقة للحصول على منصات رياضية توفر النقل المجاني للمباريات الكبرى، منها البحث على اشهر
              المواقع الرياضية المتخصصة في البث المباشر. منصة{" "}
              <strong className="text-[#0aa674]">yalla shoot</strong> الرياضية تتيح للجماهير متابعة اهم البطولات
              الكروية اليوم بث مباشر دون انقطاع مع إمكانية اختيار جودة البث التي تتلاءم مع سرعة النت لديك.
            </p>

            <h3 className="text-base font-bold text-white mb-2 mt-4">
              بث مباشر اليوم بدون تقطيع يلا شوت لايف
            </h3>
            <p className="text-sm text-slate-300">
              يتم توفير أهم المميزات التي يجب أن تتوفر في منصات البث المباشر — وكيف تختار الوسيلة المناسبة لمشاهدة مباريات اليوم
              بجودة عالية وبدون تقطيع على يلا شوت. بث بجودات متعددة لتناسب جميع سرعات الإنترنت.
              تحديث فوري لنتائج المباريات وأحداثها. جدول مباريات يومي شامل ومحدث وواجهة سهلة الاستخدام.
            </p>
          </div>

          {/* Block 2 — Match card summary */}
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800/50 p-6 md:p-8">
            <h2 className="text-lg font-bold text-white mb-4 border-b border-slate-700 pb-2">
              بطاقة مباراة {home} VS {away}
            </h2>
            <dl className="grid grid-cols-1 gap-y-2 text-sm">
              {[
                { label: "البطولة", value: comp },
                { label: "اسم القناة", value: match.channel || "غير معروف" },
                { label: "تاريخ المباراة", value: match.date ? new Date(match.date).toLocaleDateString("ar-EG-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }) : new Date().toLocaleDateString("ar-EG-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }) },
                { label: "توقيت المباراة", value: match.time ? `${match.time} PM بتوقيت الرياض` : "—" },
                { label: "المعلق", value: match.commentator || "غير معروف" },
                
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between border-b border-slate-800 pb-2">
                  <dt className="font-semibold text-slate-400">{label}</dt>
                  <dd className="text-[#0aa674] font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Block 3 — About the broadcast */}
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800/50 p-6 md:p-8">
            <h2 className="text-lg font-bold text-white mb-3 border-b border-slate-700 pb-2 text-right" dir="rtl">
               حول المباراة
            </h2>
              <p className="text-sm text-slate-300 mb-4 text-right" dir="rtl">
                تواجه {home} نظيرها {away} {match.time ? ` ابتداءً من الساعة ${match.time}` : " اليوم"}.
                تأتي هذه المباراة ضمن منافسات <strong className="text-[#0aa674]">{comp}</strong>.
                تابع البث المباشر عبر يلا شوت (Yalla Shoot) لتغطية شاملة بجودة HD وبدون انقطاع.
              </p>

            <h3 className="text-base font-bold text-[#0aa674] mb-2">
              {comp} — {home} ضد {away}
            </h3>
            <p className="text-sm text-slate-300 mb-2">
              {comp}{match.time ? ` — ${match.time}` : ""}
            </p>
            <p className="text-sm text-slate-300 mb-4">
              تابع مباراة {home} ضد {away} بث مباشر اليوم ضمن منافسات {comp} عبر موقع يلا شوت.
              يقدّم لك يلا شوت تغطية شاملة تشمل البث المباشر بجودة عالية HD دون تقطيع، مع التشكيلة
              المتوقعة للفريقين وآخر الأخبار قبل انطلاق المباراة. تابع أيضاً إحصائيات المواجهات
              السابقة بين {home} و{away} ونتائج الجولات الأخيرة. سواء كنت تشاهد من الهاتف
              المحمول أو الحاسوب، يضمن لك يلا شوت تجربة مشاهدة سلسة مع سيرفرات بث متعددة
              لضمان أفضل اتصال ممكن. لا تفوّت متابعة أهداف وملخص المباراة فور انتهائها.
            </p>
            {match.channel && (
              <p className="text-sm text-slate-300">
                <strong className="text-slate-200">القناة الناقلة:</strong>{" "}
                <span className="text-[#0aa674] font-semibold">{match.channel}</span>
              </p>
            )}
          </div>

          {/* Block 4 — FAQ for SERP rich results */}
          <div className="bg-slate-900/50 rounded-2xl border border-slate-800/50 p-6 md:p-8">
            <h2 className="text-lg font-bold text-white mb-4 border-b border-slate-700 pb-2">
              أسئلة شائعة — مباراة {home} و{away}
            </h2>
            <div className="space-y-4 text-sm">
              <div>
                <h3 className="font-bold text-white mb-1">ما هي القناة الناقلة لمباراة {home} و{away}؟</h3>
                <p className="text-slate-300">يمكنك مشاهدة مباراة {home} ضد {away} عبر قناة {match.channel || "البث المباشر"} أو عبر البث المباشر المجاني على موقع يلا شوت yalla shoot.</p>
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">ما هو موعد مباراة {home} و{away}؟</h3>
                <p className="text-slate-300">تنطلق مباراة {home} ضد {away} في تمام الساعة {match.time || "—"} ضمن بطولة {comp}.</p>
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">أين أشاهد مباراة {home} و{away} بث مباشر؟</h3>
                <p className="text-slate-300">يمكنك متابعة مباراة {home} ضد {away} بث مباشر مجاناً عبر موقع يلا شوت yalashout.com بجودة عالية HD بدون تقطيع وبدون اشتراك.</p>
              </div>
              <div>
                <h3 className="font-bold text-white mb-1">هل يلا شوت مجاني؟</h3>
                <p className="text-slate-300">نعم، يلا شوت موقع مجاني بالكامل يوفر بث مباشر لجميع مباريات اليوم بدون تسجيل أو اشتراك مدفوع، مع سيرفرات متعددة لضمان أفضل جودة.</p>
              </div>
            </div>
          </div>

        </article>

        {/* ── Back CTA ── */}
        <div className="text-center pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#0aa674] hover:underline"
          >
            <ArrowRight className="w-4 h-4" />
            عودة إلى جدول المباريات
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
