import "./globals.css";
import { Toaster } from "sonner";
import QueryProvider from "@/providers/QueryProvider";
import { Cairo, IBM_Plex_Sans_Arabic } from "next/font/google";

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
  metadataBase: new URL("https://Yallashoot.com"),
  title: {
    default: "Yallashoot - جدول مباريات اليوم وبث مباشر",
    template: "%s | Yallashoot",
  },
  description:
    "تابع أحدث نتائج مباريات كرة القدم، البث المباشر، وجداول المباريات للدوريات العالمية والمحلية في Yallashoot.",
  keywords: [
    "مباريات اليوم",
    "كورة",
    "بث مباشر",
    "كرة القدم",
    "الدوري الانجليزي",
    "الدوري الاسباني",
    "دوري روشن",
    "Live Football",
    "Match Schedule",
    "Yallashoot",
  ],
  authors: [{ name: "Yallashoot Team" }],
  creator: "Yallashoot",
  publisher: "Yallashoot",
  alternates: {
    canonical: "https://Yallashoot.com",
  },
  verification: {
    google: "a_BdI3p-yHYsUxcVQ_4PdB9iVR98xbnTf0aHEhhe47w", // Replace with your actual Google Search Console verification code
  },
  openGraph: {
    title: "Yallashoot - جدول مباريات اليوم وبث مباشر",
    description:
      "تابع أحدث نتائج مباريات كرة القدم، البث المباشر، وجداول المباريات للدوريات العالمية والمحلية.",
    url: "https://Yallashoot.com",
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
    title: "Yallashoot - جدول مباريات اليوم",
    description: "تابع نتائج المباريات وجداول البطولات العالمية والمحلية.",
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
  url: "https://Yallashoot.com",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://Yallashoot.com/?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "يلا شوت",
  alternateName: "Yallashoot",
  url: "https://Yallashoot.com",
  logo: "https://Yallashoot.com/logo.png",
  sameAs: [
    "https://www.facebook.com/profile.php?id=61584373584701",
    "https://t.me/+kDM7uK-Kq20wODlk",
    "https://www.tiktok.com/@Yallashoot.com",
    "https://x.com/six1398361",
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${ibmPlexSansArabic.variable}`} suppressHydrationWarning>
      <head>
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
              {/* Content */}
              <div className="relative z-10">{children}</div>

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
