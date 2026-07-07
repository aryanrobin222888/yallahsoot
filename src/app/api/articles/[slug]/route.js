/**
 * /api/articles/[slug] — جلب / حذف مقال واحد
 *
 * GET    → جلب مقال بالـ slug
 * DELETE → حذف مقال + إخبار Google بالحذف
 */

import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import SiteArticle from "@/models/SiteArticle";
import { pingGoogleIndex } from "@/lib/googleIndexing";
import { pingIndexNow } from "@/lib/indexNow";
import { SITE_URL } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

// ─── GET: جلب مقال واحد ──────────────────────────────────────────────────────
export async function GET(req, { params }) {
  try {
    await connectDB();
    const { slug } = await params;
    const { searchParams } = new URL(req.url);
    const site = searchParams.get("site") || "yallashoot";

    const article = await SiteArticle.findOne({ site, slug }).lean();
    if (!article) {
      return NextResponse.json({ error: "المقال غير موجود" }, { status: 404 });
    }

    return NextResponse.json({ article });
  } catch (err) {
    console.error("[Articles/slug] GET error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// ─── DELETE: حذف مقال + إبلاغ Google ──────────────────────────────────────────
export async function DELETE(req, { params }) {
  const adminSecret = req.headers.get("x-admin-secret");
  if (process.env.ADMIN_SECRET && adminSecret !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const { slug } = await params;
    const { searchParams } = new URL(req.url);
    const site = searchParams.get("site") || "yallashoot";

    const deleted = await SiteArticle.findOneAndDelete({ site, slug });
    if (!deleted) {
      return NextResponse.json({ error: "المقال غير موجود" }, { status: 404 });
    }

    // إبلاغ Google بالحذف (URL_DELETED) + Bing
    const articleUrl = `${SITE_URL}/news/${slug}`;
    pingGoogleIndex(articleUrl, "URL_DELETED").catch(() => {});
    pingIndexNow(articleUrl).catch(() => {});

    return NextResponse.json({ success: true, slug, deleted: true });
  } catch (err) {
    console.error("[Articles/slug] DELETE error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
