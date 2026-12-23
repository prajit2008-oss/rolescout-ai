import type { MetadataRoute } from "next";

const APP_URL = "https://rolescout-ai-henna.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: APP_URL,
      lastModified: new Date("2026-12-23"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
