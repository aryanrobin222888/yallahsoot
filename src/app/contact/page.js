import ContactForm from "./ContactForm";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.yallahsoot.com";

export const metadata = {
  title: "تواصل معنا — يلا شوت الجديد",
  description:
    "تواصل مع فريق يلا شوت الجديد (Yallahsoot) لأي استفسار حول مباريات اليوم، البث المباشر، الإعلانات، أو الإبلاغ عن أي مشاكل تقنية تواجهك أثناء تصفح الموقع.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: `${SITE_URL}/contact`,
  },
  openGraph: {
    title: "تواصل معنا — يلا شوت الجديد",
    description: "تواصل مع فريق يلا شوت الجديد لأي استفسار حول مباريات اليوم، البث المباشر، الإعلانات، أو الإبلاغ عن أي مشاكل تقنية تواجهك أثناء تصفح الموقع.",
    url: `${SITE_URL}/contact`,
    images: ["/og-image.jpg"],
    type: "website",
    siteName: "يلا شوت الجديد",
    locale: "ar_AR",
  },
  twitter: {
    card: "summary_large_image",
    title: "تواصل معنا — يلا شوت",
    description: "تواصل مع فريق يلا شوت لأي استفسار حول مباريات اليوم، البث المباشر، أو الإعلانات.",
    images: ["/og-image.jpg"],
  },
};

export default function ContactPage() {
  return <ContactForm />;
}
