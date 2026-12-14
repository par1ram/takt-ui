import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { pageMetadata } from "@/lib/seo";
import { SiteLayout } from "@/components/site-layout";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
export const metadata: Metadata = pageMetadata("en");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteLayout lang="en" fontClassName={geist.variable}>{children}</SiteLayout>;
}
