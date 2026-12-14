import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { pageMetadata } from "@/lib/seo";
import { SiteLayout } from "@/components/site-layout";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["cyrillic", "latin"] });
export const metadata: Metadata = pageMetadata("ru");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteLayout lang="ru" fontClassName={geist.variable}>{children}</SiteLayout>;
}
