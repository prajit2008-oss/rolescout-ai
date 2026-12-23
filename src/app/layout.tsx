import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const APP_URL = "https://rolescout-ai-henna.vercel.app";

export const viewport: Viewport = {
  themeColor: "#080C14",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "RoleScout AI — Intelligent Career Discovery & Application Platform",
    template: "%s | RoleScout AI",
  },
  description:
    "Discover relevant engineering opportunities, verify public employer GitHub technology signals, understand explainable 60/25/15 fit scores, tailor truth-checked resumes, practice mock interviews, and track applications across English, Tamil, and Hindi.",
  keywords: [
    "RoleScout AI",
    "AI career intelligence",
    "engineering internship discovery",
    "GitHub employer verification",
    "explainable job fit score",
    "resume truth audit",
    "mock technical interview",
    "application tracker",
    "multilingual AI",
  ],
  openGraph: {
    type: "website",
    url: APP_URL,
    siteName: "RoleScout AI",
    title: "RoleScout AI — Intelligent Career Discovery & Application Platform",
    description:
      "Your next opportunity shouldn't be hidden behind hundreds of job listings. Discover, verify, score, tailor, and track intelligently.",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "RoleScout AI — Intelligent Career Discovery & Application Platform",
    description:
      "Multilingual AI career discovery, GitHub employer evidence, explainable 60/25/15 scoring, and human-approved outreach.",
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
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} dark scroll-smooth`}
    >
      <body className="min-h-screen flex flex-col bg-[#080C14] text-slate-100 antialiased font-sans selection:bg-emerald-500/30 selection:text-emerald-100">
        {children}
      </body>
    </html>
  );
}
