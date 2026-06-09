import { redirect } from "next/navigation";

// 301 redirect: /world-cup/news/[slug] → /news/[slug]
// All WC articles are now accessible from /news
export default async function WCArticleRedirect({ params }) {
  const { slug } = await params;
  redirect(`/news/${slug}`);
}
