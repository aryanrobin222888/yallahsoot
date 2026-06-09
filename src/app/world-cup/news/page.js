import { redirect } from "next/navigation";

// 301 redirect: /world-cup/news → /news
export default function WCNewsRedirect() {
  redirect("/news");
}
