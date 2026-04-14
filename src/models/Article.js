import mongoose from "mongoose";

const ArticleSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  content: { type: String, required: true },
  metaDescription: { type: String },
  matchId: { type: String },
  tournamentId: { type: String },
  coverLogos: {
    home: { type: String },
    away: { type: String },
  },
  status: { type: String, default: "PUBLISHED" },
}, { timestamps: true });

export default mongoose.models.Article || mongoose.model("Article", ArticleSchema);
