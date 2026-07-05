import "./globals.css";
import { Toaster } from "sonner";
import QueryProvider from "@/providers/QueryProvider";
import { Cairo } from "next/font/google";
import Script from "next/script";
import PWAInstallPrompt from "@/components/PWAInstallPrompt";



const cairo = Cairo({
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-cairo",
});

export const metadata = {
  metadataBase: new URL("https://yellashoots.com"),
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [
      { url: "/icon.png", type: "image/png", sizes: "192x192" },
    ],
  },
  title: {
    default: "يلا شوت | مباريات اليوم بث مباشر لايف | Yalla Shoot",
    template: "%s | يلا شوت - Yalla Shoot",
  },
  description:
    "جدول مباريات اليوم بث مباشر ونتائج المباريات للدوريات العالمية والمحلية عبر يلا شوت Yalla Shoot. تغطية حصرية ومباشرة.",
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
    canonical: "https://yellashoots.com",
  },
  verification: {
    google: "zi3MaFlJS4uyF0iUB7pphX7skxaNQMC4rar9NErGyGE",
    // ── Bing Webmaster Tools ──
    // الحصول على الكود: https://www.bing.com/webmasters → Add Site → Meta Tag
    other: {
      "msvalidate.01": "E985DFA56D4E53E2ABC376166D48BBE4",
    },
  },
  openGraph: {
    title: "Yalla Shoot | يلا شوت | مباريات اليوم بث مباشر لايف | yallashoot",
    description:
      "تابع مباريات اليوم بث مباشر ونتائج البطولات العالمية والمحلية عبر يلا شوت Yalla Shoot الجديد بدون تقطيع وبشكل حصري.",
    url: "https://yellashoots.com",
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
  url: "https://yellashoots.com",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://yellashoots.com/?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "يلا شوت",
  alternateName: "Yallashoot",
  url: "https://yellashoots.com",
  logo: "https://yellashoots.com/logo.png",
  sameAs: [
    "https://www.facebook.com/profile.php?id=61584373584701",
    "https://t.me/+kDM7uK-Kq20wODlk",
    "https://www.tiktok.com/@yellashoots.com",
    "https://x.com/six1398361",
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable} suppressHydrationWarning>
      <head>
        {/* ── Preconnect hints for critical origins (reduce latency) ── */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://img.sofascore.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.sofascore.com" />
        <link rel="dns-prefetch" href="https://img.sofascore.com" />
        <link rel="dns-prefetch" href="https://flagcdn.com" />
        {/* ── Preload LCP image (logo) ── */}
        <link rel="preload" href="/logo.webp" as="image" type="image/webp" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body style={{ backgroundColor: "#020617", color: "#f8fafc" }} suppressHydrationWarning>
        <QueryProvider>
          {children}
          <Toaster position="bottom-left" richColors closeButton />
          <PWAInstallPrompt />
          {/* ── Google Analytics (deferred — does NOT block rendering) ── */}
          <Script
            src="https://www.googletagmanager.com/gtag/js?id=G-9E1PW5Y7B4"
            strategy="afterInteractive"
          />
          <Script id="gtag-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-9E1PW5Y7B4');
            `}
          </Script>
          <Script id="smart-popunder" strategy="afterInteractive">
            {`
              (function() {
                if (typeof window === 'undefined') return;

                // 1. Exclude Bots/Crawlers based on User-Agent
                var botPattern = /bot|googlebot|crawler|spider|robot|crawling|lighthouse|chrome-lighthouse|google-coop/i;
                if (botPattern.test(navigator.userAgent)) return;

                var AD_URL = "https://fluffy-machine.com/bT3vV.0QP-3/pgvsbKmoV/JYZWDf0h3/MYTRgH4pMDjGA/xpLVTxcLxJOvDSgwytM/D/UZ";
                var CAPPING_KEY = "ys_pop_capped_ys";
                var CAP_DURATION_MS = 5 * 60 * 1000; // 5 minutes capping

                var humanVerified = false;
                var popupTriggered = false;

                function triggerPopunder() {
                  var last = localStorage.getItem(CAPPING_KEY);
                  if (last && (Date.now() - parseInt(last, 10) < CAP_DURATION_MS)) {
                    return;
                  }

                  try {
                    var win = window.open(AD_URL, "_blank");
                    if (win) {
                      localStorage.setItem(CAPPING_KEY, Date.now().toString());
                      removeAdListeners();
                      popupTriggered = true;
                    }
                  } catch (e) {
                    console.error("Popunder blocked:", e);
                  }
                }

                function handleUserClick() {
                  if (humanVerified && !popupTriggered) {
                    triggerPopunder();
                  }
                }

                function verifyHuman() {
                  if (humanVerified) return;
                  humanVerified = true;

                  // Remove verification event listeners
                  var verifyEvents = ["mousemove", "scroll", "keydown", "touchstart"];
                  verifyEvents.forEach(function(event) {
                    window.removeEventListener(event, verifyHuman);
                  });

                  // Add actual click/touchstart/mousedown listeners to capture popunder trigger
                  var adEvents = ["click", "mousedown", "touchstart"];
                  adEvents.forEach(function(event) {
                    window.addEventListener(event, handleUserClick, { capture: true, passive: true });
                  });
                }

                function removeAdListeners() {
                  var adEvents = ["click", "mousedown", "touchstart"];
                  adEvents.forEach(function(event) {
                    window.removeEventListener(event, handleUserClick, { capture: true });
                  });
                }

                // Initialize check if not currently capped
                var last = localStorage.getItem(CAPPING_KEY);
                if (!last || (Date.now() - parseInt(last, 10) >= CAP_DURATION_MS)) {
                  var verifyEvents = ["mousemove", "scroll", "keydown", "touchstart"];
                  verifyEvents.forEach(function(event) {
                    window.addEventListener(event, verifyHuman, { passive: true });
                  });
                }
              })();
            `}
          </Script>
        </QueryProvider>
      </body>
    </html>
  );
}
