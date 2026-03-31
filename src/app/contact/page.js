import ContactForm from "./ContactForm";

export const metadata = {
  title: "تواصل معنا — يلا شوت",
  description:
    "تواصل مع فريق يلا شوت لأي استفسار حول مباريات اليوم أو البث المباشر.",
  alternates: {
    canonical: "https://Yallashoot.com/contact",
  },
};

export default function ContactPage() {
  return <ContactForm />;
}
