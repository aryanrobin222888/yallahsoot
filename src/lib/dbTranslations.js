import connectDB from "./db";
import mongoose from "mongoose";
import { getArabicTeamName } from "./teamTranslations";

export async function translateNameToArabic(englishName) {
  if (!englishName) return englishName;
  const trimmed = englishName.trim();
  if (!trimmed) return englishName;

  try {
    await connectDB();
    const db = mongoose.connection.db;
    const key = trimmed.toLowerCase();
    
    const doc = await db.collection("translations").findOne({ englishKey: key });
    if (doc?.arabicValue) {
      return doc.arabicValue;
    }
  } catch (e) {
    console.warn("[Translation Lookup Error]:", e.message);
  }

  // Fallback to static mapping
  return getArabicTeamName(trimmed);
}
