import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

const APP_URL = "https://rolescout-ai-henna.vercel.app";

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
  colorScheme: "light",
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "RoleScout AI — Career Discovery & Application Intelligence",
    template: "%s | RoleScout AI",
  },
  description:
    "Discover relevant engineering opportunities, understand explainable 60/25/15 fit scores, verify public employer GitHub signals, tailor truth-checked resumes, and manage your application journey in English, Tamil, and Hindi.",
  keywords: [
    "RoleScout AI",
    "career intelligence",
    "engineering internship discovery",
    "GitHub employer verification",
    "explainable job matching",
    "resume diff",
    "application tracker",
    "multilingual AI",
  ],
  openGraph: {
    type: "website",
    url: APP_URL,
    siteName: "RoleScout AI",
    title: "RoleScout AI — Find opportunities that move your career forward",
    description:
      "Discover relevant jobs, understand your professional fit, explore employer technology, and manage your application journey with intelligent career tools.",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "RoleScout AI — Career Discovery & Application Intelligence",
    description:
      "Editorial AI career workspace with GitHub verification, explainable 60/25/15 matching, and human-approved outreach.",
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
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <body className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#171715] antialiased font-sans selection:bg-[#1B4D3E]/15 selection:text-[#171715]">
        {children}
      </body>
    </html>
  );
}
