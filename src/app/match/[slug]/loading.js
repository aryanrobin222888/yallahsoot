import Logo from "@/components/ui/Logo";
import { ArrowLeft, Trophy } from "lucide-react";

export default function MatchLoading() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col" dir="rtl">
      {/* الهيدر المؤقت */}
      <header className="bg-slate-900/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="opacity-50">
            <Logo />
          </div>
          <nav>
            <div className="flex items-center gap-1.5 text-sm text-slate-500 font-medium cursor-not-allowed">
              الجدول الكامل
              <ArrowLeft className="w-4 h-4" />
            </div>
          </nav>
        </div>
      </header>

      {/* المحتوى المؤقت النابض */}
      <main className="max-w-4xl mx-auto px-4 md:px-6 py-8 flex-1 w-full space-y-6 animate-pulse">
        {/* رابط البطولة */}
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <Trophy className="w-3.5 h-3.5 text-slate-800" />
          <div className="h-4 w-24 bg-slate-800 rounded"></div>
        </div>

        {/* العنوان */}
        <div className="flex flex-col items-center space-y-3">
          <div className="h-8 w-64 sm:w-80 bg-slate-800 rounded"></div>
          <div className="h-6 w-32 bg-slate-800 rounded-full"></div>
        </div>

        {/* بطاقة النتيجة المؤقتة */}
        <div className="bg-[#1e293b] rounded-2xl border border-slate-800 p-6 md:p-8">
          <div className="flex items-center justify-between gap-4">
            {/* الفريق المستضيف */}
            <div className="flex flex-col items-center gap-3 flex-1">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-slate-800 rounded-full border border-slate-700"></div>
              <div className="h-4 w-16 sm:w-24 bg-slate-800 rounded"></div>
            </div>

            {/* علامة VS الوسطى */}
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-12 bg-slate-800 rounded"></div>
              <div className="h-3 w-16 bg-slate-800 rounded"></div>
            </div>

            {/* الفريق الضيف */}
            <div className="flex flex-col items-center gap-3 flex-1">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-slate-800 rounded-full border border-slate-700"></div>
              <div className="h-4 w-16 sm:w-24 bg-slate-800 rounded"></div>
            </div>
          </div>
        </div>

        {/* منطقة البث والتبويبات المؤقتة */}
        <div className="bg-[#1e293b] rounded-2xl border border-slate-800 p-6 space-y-6">
          <div className="flex justify-center border-b border-slate-800 pb-4 gap-4">
            <div className="h-8 w-20 bg-slate-800 rounded"></div>
            <div className="h-8 w-20 bg-slate-800 rounded"></div>
            <div className="h-8 w-20 bg-slate-800 rounded"></div>
          </div>
          <div className="space-y-3">
            <div className="h-4 w-full bg-slate-800 rounded"></div>
            <div className="h-4 w-5/6 bg-slate-800 rounded"></div>
            <div className="h-4 w-4/5 bg-slate-800 rounded"></div>
          </div>
        </div>
      </main>
    </div>
  );
}
