import "./globals.css";
import { Toaster } from "sonner";
import QueryProvider from "@/providers/QueryProvider";

export const metadata = {
  metadataBase: new URL("https://yalashout.com"), // Replace with actual domain when deployed
  title: {
    default: "Yalashout - جدول مباريات اليوم وبث مباشر",
    template: "%s | Yalashout",
  },
  description:
    "تابع أحدث نتائج مباريات كرة القدم، البث المباشر، وجداول المباريات للدوريات العالمية والمحلية في YallaShoot.",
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
    "Yalashout",
  ],
  authors: [{ name: "Yalashout Team" }],
  creator: "Yalashout",
  publisher: "Yalashout",
  openGraph: {
    title: "Yalashout - جدول مباريات اليوم وبث مباشر",
    description:
      "تابع أحدث نتائج مباريات كرة القدم، البث المباشر، وجداول المباريات للدوريات العالمية والمحلية.",
    url: "https://yalashout.com",
    siteName: "Yalashout",
    locale: "ar_SA",
    type: "website",
    images: [
      {
        url: "/og-image.jpg", // Ensure this image exists or is added later
        width: 1200,
        height: 630,
        alt: "Yalashout - Live Matches",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Yalashout - جدول مباريات اليوم",
    description: "تابع نتائج المباريات وجداول البطولات العالمية والمحلية.",
    images: ["/og-image.jpg"],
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

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800;900&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <QueryProvider>
          {/* Subtle emerald glow at top */}
          <div className="bg-glow" />

          {/* Content */}
          <div className="relative z-10">{children}</div>

          {/* Toast */}
          <Toaster
            position="bottom-left"
            theme="dark"
            richColors
            closeButton
            toastOptions={{
              style: {
                background: "#18181b",
                border: "1px solid rgba(255,255,255,0.06)",
                color: "#fafafa",
              },
            }}
          />
        </QueryProvider>
      </body>
    </html>
  );
}
