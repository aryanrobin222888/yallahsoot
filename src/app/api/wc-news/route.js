import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import WCArticle from "@/models/WCArticle";

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const page = parseInt(searchParams.get("page") || "1");
    const skip = (page - 1) * limit;

    const articles = await WCArticle.find({ status: "PUBLISHED" })
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("title slug excerpt imageUrl imageAlt tags author publishedAt")
      .lean();

    const total = await WCArticle.countDocuments({ status: "PUBLISHED" });

    return NextResponse.json({ articles, total, page, limit });
  } catch (err) {
    console.error("[WC News] GET error:", err);
    return NextResponse.json({ articles: [], total: 0 }, { status: 200 });
  }
}
