import "./globals.css";
import { Toaster } from "sonner";
import QueryProvider from "@/providers/QueryProvider";
import { Cairo, IBM_Plex_Sans_Arabic } from "next/font/google";
import LeftSidebarAds from "@/components/LeftSidebarAds";
import RightSidebarAds from "@/components/RightSidebarAds";
import Script from "next/script";
import CappedPopunder from "@/components/CappedPopunder";



const cairo = Cairo({
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-cairo",
});

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-ibm",
});

export const metadata = {
  metadataBase: new URL("https://yalashout.com"),
  title: {
    default: "يلا شوت | مباريات اليوم بث مباشر لايف | Yalla Shoot",
    template: "%s | يلا شوت - Yalla Shoot",
  },
  description:
    "تابع أحدث نتائج مباريات كرة القدم، البث المباشر، وجداول المباريات للدوريات العالمية والمحلية في يلا شوت Yalla Shoot. تغطية حصرية ومباشرة لكل الأحداث الرياضية.",
  keywords: [
    "yalla shoot",
    "يلا شوت",
    "yallashoot",
    "بث مباشر مباريات اليوم",
    "yalla shoot live",
    "يلا شوت بث مباشر",
    "مباريات اليوم بث مباشر",
    "yalla live",
    "بث مباشر",
    "يلا شوت بث مباشر الان",
    "يلا لايف",
    "يلا شوت لايف",
    "yalla shoot koora",
    "yalla shot",
    "يلا شوت مباشر الان",
    "يلا شووت",
    "بث مباشر يلا شوت",
    "yalla tv",
    "yalla shoot live koora",
    "مشاهدة مباريات اليوم بث مباشر",
    "يلا شوت مباشر",
    "yallah shoot",
    "يلا شوط",
    "يلا شوت الجديد",
    "يلاشوط",
    "كوره لايف يلا شوت",
    "مباريات اليوم",
    "بث مباشر لايف",
    "كورة",
    "كرة القدم",
    "Live Football",
  ],
  authors: [{ name: "Yallashoot Team" }],
  creator: "Yallashoot",
  publisher: "Yallashoot",
  alternates: {
    canonical: "https://yalashout.com",
  },
  verification: {
    google: "a_BdI3p-yHYsUxcVQ_4PdB9iVR98xbnTf0aHEhhe47w", // Replace with your actual Google Search Console verification code
  },
  openGraph: {
    title: "Yalla Shoot | يلا شوت | مباريات اليوم بث مباشر لايف | yallashoot",
    description:
      "تابع أهم مباريات اليوم بث مباشر عبر يلا شوت الجديد. تغطية حصرية ومباشرة لنتائج المباريات، أخبار الدوريات العالمية والمحلية، وتفاصيل البطولات الكبرى لحظة بلحظة وبدون تقطيع.",
    url: "https://yalashout.com",
    siteName: "يلا شوت",
    locale: "ar_AR",
    type: "website",
    images: [
      {
        url: "/og-image-generator",
        width: 1200,
        height: 630,
        alt: "يلا شوت — مباريات اليوم بث مباشر",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Yalla Shoot | يلا شوت | مباريات اليوم بث مباشر لايف | yallashoot",
    description: "تابع نتائج المباريات وجداول البطولات العالمية والمحلية وتغطية حصرية لأهم الأحداث الرياضية والبث المباشر عبر يلا شوت.",
    site: "@Yallashoot",
    images: ["/og-image-generator"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "يلا شوت",
  alternateName: "Yallashoot",
  url: "https://yalashout.com",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://yalashout.com/?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "يلا شوت",
  alternateName: "Yallashoot",
  url: "https://yalashout.com",
  logo: "https://yalashout.com/logo.png",
  sameAs: [
    "https://www.facebook.com/profile.php?id=61584373584701",
    "https://t.me/+kDM7uK-Kq20wODlk",
    "https://www.tiktok.com/@yalashout.com",
    "https://x.com/six1398361",
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${ibmPlexSansArabic.variable}`} suppressHydrationWarning>
      <head>
        {/* Clickadu Domain Verification */}
        <meta name="clckd" content="2ea6cd5ea9214fdfa76c3e1bdf4c2e86" />
        {/* Google tag (gtag.js) */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-J0CR319JR3"></script>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());

              gtag('config', 'G-J0CR319JR3');
            `,
          }}
        />
        {/* ── Preconnect hints for critical origins (reduce latency) ── */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.sofascore.com" />
        <link rel="dns-prefetch" href="https://img.sofascore.com" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {/* Monetag Service Worker Registration Script (Push Notifications & Vignettes) */}
        {process.env.NEXT_PUBLIC_MONETAG_SW_ZONE_ID && process.env.NEXT_PUBLIC_MONETAG_SW_DOMAIN && (
          <Script
            id="monetag-push-sw"
            src={`https://${process.env.NEXT_PUBLIC_MONETAG_SW_DOMAIN}/act/files/micro.tag.min.js?z=${process.env.NEXT_PUBLIC_MONETAG_SW_ZONE_ID}`}
            data-zone={process.env.NEXT_PUBLIC_MONETAG_SW_ZONE_ID}
            strategy="afterInteractive"
          />
        )}
        {/* Monetag Standalone Vignette Banner (Beautiful tag) */}
        {process.env.NEXT_PUBLIC_MONETAG_VIGNETTE_ZONE_ID && process.env.NEXT_PUBLIC_MONETAG_VIGNETTE_DOMAIN && (
          <Script
            id="monetag-vignette"
            src={`https://${process.env.NEXT_PUBLIC_MONETAG_VIGNETTE_DOMAIN}/vignette.min.js`}
            data-zone={process.env.NEXT_PUBLIC_MONETAG_VIGNETTE_ZONE_ID}
            strategy="afterInteractive"
          />
        )}
        {/* Monetag Standalone In-Page Push (Fair tag / Lucky tag) */}
        {process.env.NEXT_PUBLIC_MONETAG_INPAGE_PUSH_ZONE_ID && process.env.NEXT_PUBLIC_MONETAG_INPAGE_PUSH_DOMAIN && (
          <Script
            id="monetag-inpage-push"
            src={`https://${process.env.NEXT_PUBLIC_MONETAG_INPAGE_PUSH_DOMAIN}/tag.min.js`}
            data-zone={process.env.NEXT_PUBLIC_MONETAG_INPAGE_PUSH_ZONE_ID}
            strategy="afterInteractive"
          />
        )}
      </head>
      <body style={{ backgroundColor: "#020617", color: "#f8fafc" }} suppressHydrationWarning>
            <QueryProvider>
              {/* Capped Popunder Loader (Runs once per user per 24h) */}
              <CappedPopunder />
              {/* Content and Sidebar Wrapper */}
              <div className="relative z-10 min-h-screen flex flex-col">
                <div className="flex-1 w-full max-w-[1600px] mx-auto px-4 md:px-6 flex gap-6 relative">
                  {/* Sticky Left Sidebar Ads Column (يمين في وضع RTL) */}
                  <LeftSidebarAds />

                  {/* Main Content Column */}
                  <div className="flex-1 min-w-0">
                    {children}
                  </div>

                  {/* Sticky Right Sidebar Ads Column (يسار في وضع RTL) */}
                  <RightSidebarAds />
                </div>
              </div>

              {/* Toast */}
              <Toaster
                position="bottom-left"
                richColors
                closeButton
              />
            </QueryProvider>
      </body>
    </html>
  );
}
