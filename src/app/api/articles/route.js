/**
 * /api/articles — CRUD للمقالات العامة (SiteArticle) مع Indexing تلقائي
 *
 * GET  → جلب المقالات المنشورة (paginated)
 * POST → إضافة مقال جديد + ping Google + Bing فوراً
 *
 * محمي بـ x-admin-secret header
 */

import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import SiteArticle from "@/models/SiteArticle";
import { pingGoogleIndex } from "@/lib/googleIndexing";
import { pingIndexNow } from "@/lib/indexNow";

export const dynamic = "force-dynamic";

// ─── GET: جلب المقالات المنشورة ───────────────────────────────────────────────
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const page  = parseInt(searchParams.get("page")  || "1");
    const skip  = (page - 1) * limit;
    const site  = searchParams.get("site") || "yallashoot";

    const articles = await SiteArticle.find({ site, status: "PUBLISHED" })
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("title slug excerpt imageUrl imageAlt tags author publishedAt")
      .lean();

    const total = await SiteArticle.countDocuments({ site, status: "PUBLISHED" });

    return NextResponse.json({ articles, total, page, limit });
  } catch (err) {
    console.error("[Articles] GET error:", err);
    return NextResponse.json({ articles: [], total: 0 }, { status: 200 });
  }
}

// ─── POST: إضافة مقال جديد + indexing تلقائي ─────────────────────────────────
// Body: { title, slug, content, excerpt, imageUrl, imageAlt, tags, author, status, site }
export async function POST(req) {
  // ── حماية بالسر الإداري ────────────────────────────────────────────────────
  const adminSecret = req.headers.get("x-admin-secret");
  if (process.env.ADMIN_SECRET && adminSecret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const {
    title,
    slug,
    content,
    excerpt,
    imageUrl = "",
    imageAlt  = "",
    tags      = [],
    author    = "يلا شوت",
    status    = "PUBLISHED",
    site      = "yallashoot",
  } = body;

  if (!title || !slug || !content || !excerpt) {
    return NextResponse.json(
      { error: "الحقول المطلوبة: title, slug, content, excerpt" },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const article = await SiteArticle.create({
      site,
      title,
      slug,
      content,
      excerpt,
      imageUrl,
      imageAlt,
      tags,
      author,
      status,
      publishedAt: status === "PUBLISHED" ? new Date() : undefined,
    });

    // ── Ping Google + Bing IndexNow فوراً عند النشر (fire-and-forget) ────────
    if (status === "PUBLISHED") {
      const articleUrl = `https://www.yellashoots.com/news/${slug}`;

      pingGoogleIndex(articleUrl).catch(() => {});
      pingIndexNow(articleUrl).catch(() => {});
      // Ping Bing Sitemap أيضاً
      fetch("https://www.bing.com/ping?sitemap=https://www.yellashoots.com/sitemap.xml").catch(() => {});

      console.log(`[Articles] ✓ نُشر مقال: ${slug} — تم إرسال الـ indexing`);
    }

    return NextResponse.json({
      success: true,
      id: article._id,
      slug: article.slug,
      site: article.site,
      status: article.status,
      indexingTriggered: status === "PUBLISHED",
    });

  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json(
        { error: "مقال بهذا الـ slug موجود مسبقاً" },
        { status: 409 }
      );
    }
    console.error("[Articles] POST error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// ─── PATCH: تحديث مقال موجود + re-indexing ────────────────────────────────────
// Body: { slug, ...fieldsToUpdate }
export async function PATCH(req) {
  const adminSecret = req.headers.get("x-admin-secret");
  if (process.env.ADMIN_SECRET && adminSecret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try { body = await req.json(); } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { slug, site = "yallashoot", ...updates } = body;
  if (!slug) return NextResponse.json({ error: "slug مطلوب" }, { status: 400 });

  try {
    await connectDB();

    const updated = await SiteArticle.findOneAndUpdate(
      { site, slug },
      { $set: { ...updates, updatedAt: new Date() } },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "المقال غير موجود" }, { status: 404 });
    }

    // Re-index إذا كان المقال منشوراً
    if (updated.status === "PUBLISHED") {
      const articleUrl = `https://www.yellashoots.com/news/${slug}`;
      pingGoogleIndex(articleUrl).catch(() => {});
      pingIndexNow(articleUrl).catch(() => {});
    }

    return NextResponse.json({ success: true, slug, updated: true });

  } catch (err) {
    console.error("[Articles] PATCH error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
