export const metadata = { title: "أخبار ومقالات كأس العالم 2026 | يلا شوت" };

export default function NewsPage() {
  return (
    <div className="w-full min-h-screen bg-[#020617] overflow-hidden">
      
      {/* ── Page Hero ── */}
      <div className="relative w-full overflow-hidden"
           style={{ background: "linear-gradient(180deg, rgba(56,189,248,0.06) 0%, transparent 100%)" }}>

        {/* Grid texture */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none"
             style={{ backgroundImage: "linear-gradient(rgba(56,189,248,1) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,1) 1px, transparent 1px)", backgroundSize: "50px 50px" }}/>

        {/* Top center glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] rounded-full opacity-30 pointer-events-none"
             style={{ background: "radial-gradient(ellipse, rgba(56,189,248,0.3) 0%, transparent 70%)" }}/>

        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 pt-14 pb-10">
          <p className="text-xs font-bold text-slate-600 mb-4 flex items-center gap-2" dir="rtl">
            <span>كأس العالم 2026</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 18-6-6 6-6"/></svg>
            <span className="text-slate-400">المركز الإعلامي</span>
          </p>

          <h1 className="text-3xl md:text-5xl font-black text-white mb-3 tracking-tight" dir="rtl">
            تغطية{" "}
            <span style={{
              background: "linear-gradient(135deg, #38bdf8, #818cf8)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent"
            }}>
              إعلامية شاملة
            </span>
          </h1>
          <p className="text-sm text-slate-500 max-w-xl" dir="rtl">
            أحدث الأخبار، التقارير الحصرية، والتحليلات الخاصة ببطولة كأس العالم الأكبر والأضخم في تاريخ الساحرة المستديرة.
          </p>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
             style={{ background: "linear-gradient(to bottom, transparent, #020617)" }}/>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pb-24 mt-6" dir="rtl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Placeholder cards matching the new cosmic UI */}
          {[
            { tag: "تغطية خاصة", color: "#10b981", t: "نظرة على الملاعب الـ 16 المستضيفة للحدث الأضخم في أمريكا الشمالية.", img: "photo-1518605368461-1e1e11425171" },
            { tag: "تحليل تكتيكي", color: "#38bdf8", t: "كيف سيؤثر نظام الـ 48 منتخباً على استراتيجيات المدربين في مونديال 2026؟", img: "photo-1540747913346-19e32fc3e6bb" },
            { tag: "المنتخبات العالمية", color: "#fbbf24", t: "البرازيل والأرجنتين: هل يستمر الهيمنة اللاتينية أم تعود الكأس لأوروبا؟", img: "photo-1522778119026-d647f0596c20" },
            { tag: "المباراة الافتتاحية", color: "#ec4899", t: "كل ما تود معرفته عن حفل الافتتاح المنتظر في أزتيكا، المكسيك.", img: "photo-1620023594833-28c005b4fbfa" },
            { tag: "نجوم المونديال", color: "#8b5cf6", t: "مبابي، بيلينجهام وفينسيوس: شباب يحملون آمال أممهم في كأس العالم.", img: "photo-1551280857-2b9ebf241ac4" },
            { tag: "المنتخبات العربية", color: "#f43f5e", t: "المنتخبات العربية في المونديال القادم.. طموحات وأحلام وآمال غير مسبوقة.", img: "photo-1508344928928-7137b29339d0" },
          ].map((item, i) => (
            <div key={i} className="group relative rounded-2xl overflow-hidden cursor-pointer"
                 style={{
                   background: "rgba(255,255,255,0.015)",
                   border: "1px solid rgba(255,255,255,0.06)",
                   boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
                 }}>
              
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/40 to-transparent z-10 transition-opacity duration-500 opacity-90 group-hover:opacity-70"/>
              
              <div className="h-[250px] overflow-hidden relative">
                 <img src={`https://images.unsplash.com/${item.img}?w=800&q=80&auto=format`} alt={item.t} 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 grayscale-[0.2] group-hover:grayscale-0"/>
              </div>

              <div className="p-6 relative z-20 -mt-20">
                <span className="px-3 py-1 bg-black/50 backdrop-blur-md rounded-full text-[10px] font-black uppercase mb-3 inline-block shadow-xl"
                      style={{ color: item.color, border: `1px solid ${item.color}40` }}>
                  {item.tag}
                </span>
                <h3 className="text-white text-lg font-bold leading-snug group-hover:text-cyan-300 transition-colors">
                  {item.t}
                </h3>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="text-xs text-slate-500 font-semibold group-hover:text-slate-400">تابع القراءة</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-slate-500 group-hover:text-cyan-300 transition-colors group-hover:-translate-x-1"><path d="m15 18-6-6 6-6"/></svg>
                </div>
              </div>

            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
