import SchedulePageV2 from "@/app/page";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "يلا شوت مباريات اليوم بث مباشر | Yallashoot Matches Today",
  description:
    "جدول مباريات اليوم بث مباشر عبر موقع يلا شوت الجديد. تابع أهم مباريات اليوم لحظة بلحظة مع القنوات الناقلة والمعلقين.",
  keywords: [
    "مباريات اليوم",
    "matches today",
    "yalla shoot matches today",
    "مباريات اليوم بث مباشر",
    "يلا شوت مباريات اليوم",
  ],
  alternates: {
    canonical: "https://yalashout.com/matches-today",
  },
};

export default function MatchesTodayPage() {
  return <SchedulePageV2 />;
}
