import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const APP_URL = "https://rolescout-ai-henna.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "RoleScout AI — Autonomous Career Discovery & Outreach Workspace",
    template: "%s | RoleScout AI",
  },
  description:
    "Multilingual AI career workspace in English, Tamil, and Hindi. Discover live engineering internships, verify company GitHub stacks, calculate transparent 60/25/15 fit scores, track applications, and approve outreach safely.",
  keywords: [
    "RoleScout AI",
    "AI career agent",
    "internship finder",
    "GitHub verification",
    "job fit score",
    "application tracker",
    "Supabase RLS",
    "multilingual AI",
  ],
  openGraph: {
    type: "website",
    url: APP_URL,
    siteName: "RoleScout AI",
    title: "RoleScout AI — Autonomous Career Discovery & Outreach Workspace",
    description:
      "Discover verified internships, confirm GitHub tech stacks, score compatibility transparently (60/25/15), and manage outreach with human approval.",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "RoleScout AI — Autonomous Career Discovery & Outreach Workspace",
    description:
      "Multilingual AI internship discovery, GitHub verification, transparent 60/25/15 fit scoring, and Supabase RLS workspace.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
