import ContactForm from "./ContactForm";

export const metadata = {
  title: "تواصل معنا — يلا شوت",
  description:
    "تواصل مع فريق يلا شوت (Yallashoot) لأي استفسار حول مباريات اليوم أو البث المباشر.",
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: "https://yalashout.com/contact",
  },
  openGraph: {
    title: "تواصل معنا — يلا شوت",
    description: "تواصل مع فريق يلا شوت لأي استفسار حول مباريات اليوم أو البث المباشر",
    url: "https://yalashout.com/contact",
    images: ["/og-image.jpg"],
    type: "website",
    siteName: "يلا شوت",
    locale: "ar_AR",
  },
  twitter: {
    card: "summary_large_image",
    title: "تواصل معنا — يلا شوت",
    description: "تواصل مع فريق يلا شوت لأي استفسار",
    images: ["/og-image.jpg"],
  },
};

export default function ContactPage() {
  return <ContactForm />;
}
