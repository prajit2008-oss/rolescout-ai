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

const THEME_INIT_SCRIPT = `(function(){try{var k="rolescout_theme_v1";var s=localStorage.getItem(k);var t=(s==="dark"||s==="light")?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-theme",t);}catch(e){document.documentElement.setAttribute("data-theme","light");}})();`;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF9F6" },
    { media: "(prefers-color-scheme: dark)", color: "#111312" },
  ],
  colorScheme: "light dark",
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
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} scroll-smooth`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--rs-bg)] text-[var(--rs-ink)] antialiased font-sans selection:bg-[var(--rs-accent)]/20 selection:text-[var(--rs-ink)] transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
