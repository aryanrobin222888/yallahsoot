import connectDB from "@/lib/db";
import LiveMatch from "@/models/LiveMatch";
import WCArticle from "@/models/WCArticle";
import { generateMatchSlug } from "@/lib/matchSlug";
import { TOURNAMENT_MAP } from "@/lib/tournamentConfig";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const baseUrl = "https://yalashout.com";
  const now = new Date();

  const staticRoutes = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "always",
      priority: 1,
    },
    {
      url: `${baseUrl}/matches-today`,
      lastModified: now,
      changeFrequency: "always",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date("2026-02-01"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date("2026-02-01"),
      changeFrequency: "yearly",
      priority: 0.1,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date("2026-02-01"),
      changeFrequency: "yearly",
      priority: 0.1,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date("2026-02-01"),
      changeFrequency: "yearly",
      priority: 0.1,
    },
  ];

  const leagueRoutes = Object.keys(TOURNAMENT_MAP).map((slug) => ({
    url: `${baseUrl}/league/${slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.9,
  }));

  // World Cup static routes
  const wcRoutes = [
    { url: `${baseUrl}/world-cup`, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/world-cup/matches`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/world-cup/groups`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${baseUrl}/world-cup/news`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/world-cup/stats`, changeFrequency: "weekly", priority: 0.8 },
  ].map((r) => ({ ...r, lastModified: now }));

  let dynamicRoutes = [];
  let wcArticleRoutes = [];
  try {
    await connectDB();

    // ── WC Articles ──────────────────────────────────────────────────────────
    const wcArticles = await WCArticle.find({ status: "PUBLISHED" })
      .select("slug publishedAt updatedAt")
      .lean();

    wcArticleRoutes = wcArticles.map((a) => ({
      url: `${baseUrl}/world-cup/news/${a.slug}`,
      lastModified: a.updatedAt || a.publishedAt || now,
      changeFrequency: "weekly",
      priority: 0.9,
    }));

    // ── Match Pages ──────────────────────────────────────────────────────────
    const liveMatches = await LiveMatch.find({}).lean();

    // Collect unique slugs with their associated date
    const matchEntries = new Map();
    liveMatches.forEach((record) => {
      record.matches.forEach((match) => {
        if (match.id) {
          const slug = generateMatchSlug(match);
          if (!matchEntries.has(slug)) {
            matchEntries.set(slug, {
              date: record.date || match.startTime || null,
            });
          }
        }
      });
    });

    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

    dynamicRoutes = Array.from(matchEntries.entries())
      .map(([slug, info]) => {
        const matchDate = info.date ? new Date(info.date) : now;
        return { slug, matchDate };
      })
      .filter(({ matchDate }) => matchDate >= threeDaysAgo)
      .map(({ slug, matchDate }) => {
        const isPastMatch = matchDate < now;
        return {
          url: `${baseUrl}/match/${slug}`,
          lastModified: matchDate,
          changeFrequency: isPastMatch ? "never" : "daily",
          priority: isPastMatch ? 0.3 : 0.8,
        };
      });
  } catch (error) {
    console.error("Failed to generate dynamic sitemap routes:", error);
  }

  return [...staticRoutes, ...leagueRoutes, ...wcRoutes, ...wcArticleRoutes, ...dynamicRoutes];
}
