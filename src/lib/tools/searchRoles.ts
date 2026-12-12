import { z } from "zod";
import { isConfiguredSecret } from "@/lib/config/models";
import {
  AppError,
  EmptyResultError,
  MissingConfigError,
  RateLimitError,
  ToolTimeoutError,
  ValidationError,
} from "@/lib/errors";

const TAVILY_ENDPOINT = "https://api.tavily.com/search";
const TAVILY_TIMEOUT_MS = 12000;

export const TRUSTED_CAREER_DOMAINS: string[] = [
  "linkedin.com",
  "wellfound.com",
  "internshala.com",
  "unstop.com",
  "naukri.com",
  "indeed.com",
  "glassdoor.co.in",
  "glassdoor.com",
  "cutshort.io",
  "cuvette.tech",
  "instahyre.com",
  "ycombinator.com",
  "boards.greenhouse.io",
  "job-boards.greenhouse.io",
  "jobs.lever.co",
  "jobs.ashbyhq.com",
  "apply.workable.com",
  "jobs.smartrecruiters.com",
  "myworkdayjobs.com",
  "careers.google.com",
  "amazon.jobs",
  "careers.microsoft.com",
];

export const BLOCKED_NOISE_DOMAINS: string[] = [
  "instagram.com",
  "facebook.com",
  "twitter.com",
  "x.com",
  "youtube.com",
  "youtu.be",
  "reddit.com",
  "quora.com",
  "pinterest.com",
  "tiktok.com",
  "t.me",
  "whatsapp.com",
  "medium.com",
  "blogspot.com",
  "wordpress.com",
  "wikipedia.org",
  "geeksforgeeks.org",
  "w3schools.com",
  "tutorialspoint.com",
  "javatpoint.com",
  "freshershunt.in",
  "hirastra.com",
  "jobgrin.co.in",
  "devsunite.com",
  "myinternships.in",
  "hiredoor.in",
];

export interface SearchRolesInput {
  query: string;
  location: string;
  maxResults?: number;
  relaxConstraints?: boolean;
}

export interface TavilyRoleHit {
  title: string;
  url: string;
  content: string;
  score: number;
  sourceDomain: string;
  sourceBadge: string;
  isTrustedSource: boolean;
  postedLabel: string;
  recencyScore: number;
}

const TavilyRawResultSchema = z.object({
  title: z.string().optional().default(""),
  url: z.string().optional().default(""),
  content: z.string().optional().default(""),
  score: z.number().optional().default(0),
  published_date: z.string().nullable().optional(),
});

const TavilyApiResponseSchema = z.object({
  results: z.array(TavilyRawResultSchema).default([]),
});

const SOURCE_BADGE_MAP: ReadonlyArray<{ match: string; label: string }> = [
  { match: "greenhouse.io", label: "Greenhouse ATS" },
  { match: "lever.co", label: "Lever ATS" },
  { match: "ashbyhq.com", label: "Ashby ATS" },
  { match: "workable.com", label: "Workable ATS" },
  { match: "smartrecruiters.com", label: "SmartRecruiters ATS" },
  { match: "myworkdayjobs.com", label: "Workday Careers" },
  { match: "linkedin.com", label: "LinkedIn" },
  { match: "wellfound.com", label: "Wellfound" },
  { match: "internshala.com", label: "Internshala" },
  { match: "unstop.com", label: "Unstop" },
  { match: "naukri.com", label: "Naukri" },
  { match: "indeed.com", label: "Indeed" },
  { match: "glassdoor", label: "Glassdoor" },
  { match: "cutshort.io", label: "Cutshort" },
  { match: "cuvette.tech", label: "Cuvette" },
  { match: "instahyre.com", label: "Instahyre" },
  { match: "ycombinator.com", label: "YC Work at a Startup" },
  { match: "amazon.jobs", label: "Amazon Careers" },
  { match: "careers.google.com", label: "Google Careers" },
  { match: "careers.microsoft.com", label: "Microsoft Careers" },
];

function classifySourceDomain(rawUrl: string): {
  sourceDomain: string;
  sourceBadge: string;
  isTrustedSource: boolean;
} {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
    for (const entry of SOURCE_BADGE_MAP) {
      if (host === entry.match || host.endsWith(`.${entry.match}`) || host.includes(entry.match)) {
        return {
          sourceDomain: host,
          sourceBadge: entry.label,
          isTrustedSource: true,
        };
      }
    }

    const isOfficialCareerDomain =
      host.startsWith("careers.") ||
      host.startsWith("jobs.") ||
      host.endsWith(".careers");

    return {
      sourceDomain: host,
      sourceBadge: isOfficialCareerDomain ? "Company Careers" : host,
      isTrustedSource: isOfficialCareerDomain,
    };
  } catch {
    return {
      sourceDomain: "web",
      sourceBadge: "Verified Link",
      isTrustedSource: false,
    };
  }
}

function isBlockedOrNoiseHit(rawUrl: string, title: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const path = parsed.pathname.toLowerCase();

    if (
      BLOCKED_NOISE_DOMAINS.some(
        (blocked) => host === blocked || host.endsWith(`.${blocked}`)
      )
    ) {
      return true;
    }

    if (
      host.includes("linkedin.com") &&
      (path.startsWith("/pulse/") || path.startsWith("/learning/"))
    ) {
      return true;
    }

    if (
      path.includes("/blog/") ||
      path.includes("/tutorial/") ||
      path.includes("/courses/")
    ) {
      return true;
    }

    if (/\b\d{2,}\s+(?:\w+\s+){0,4}(?:jobs|internships|vacancies)\b/i.test(title)) {
      return true;
    }

    return false;
  } catch {
    return true;
  }
}

function extractRecencyInfo(
  title: string,
  content: string,
  publishedDate: string | null | undefined,
  timeRange: "month" | "year"
): { postedLabel: string; recencyScore: number } {
  const combined = `${title} ${content}`;

  if (publishedDate) {
    const parsedTime = Date.parse(publishedDate);
    if (!Number.isNaN(parsedTime)) {
      const ageDays = Math.max(
        0,
        Math.floor((Date.now() - parsedTime) / (1000 * 60 * 60 * 24))
      );
      if (ageDays <= 1) {
        return { postedLabel: "Today", recencyScore: 100 };
      }
      if (ageDays <= 7) {
        return { postedLabel: `${ageDays}d ago`, recencyScore: 95 - ageDays };
      }
      if (ageDays <= 30) {
        return { postedLabel: `${ageDays}d ago`, recencyScore: 88 - Math.floor(ageDays / 2) };
      }
      return { postedLabel: publishedDate.slice(0, 10), recencyScore: 55 };
    }
  }

  const hoursMatch = combined.match(/\b(\d{1,2})\s+hours?\s+ago\b/i);
  if (hoursMatch?.[1]) {
    return { postedLabel: `${hoursMatch[1]}h ago`, recencyScore: 100 };
  }

  if (/\b(just now|today|posted today)\b/i.test(combined)) {
    return { postedLabel: "Today", recencyScore: 100 };
  }

  if (/\byesterday\b/i.test(combined)) {
    return { postedLabel: "1d ago", recencyScore: 96 };
  }

  const daysMatch = combined.match(/\b(\d{1,2})\s+days?\s+ago\b/i);
  if (daysMatch?.[1]) {
    const days = Number.parseInt(daysMatch[1], 10);
    return {
      postedLabel: `${days}d ago`,
      recencyScore: Math.max(70, 96 - days),
    };
  }

  const weeksMatch = combined.match(/\b(\d{1,2})\s+weeks?\s+ago\b/i);
  if (weeksMatch?.[1]) {
    const weeks = Number.parseInt(weeksMatch[1], 10);
    return {
      postedLabel: `${weeks}w ago`,
      recencyScore: Math.max(60, 86 - weeks * 6),
    };
  }

  const monthYearMatch = combined.match(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(202[5-7])\b/i
  );
  if (monthYearMatch?.[1] && monthYearMatch[2]) {
    const year = Number.parseInt(monthYearMatch[2], 10);
    const monthShort = monthYearMatch[1].slice(0, 3);
    const currentYear = new Date().getUTCFullYear();
    return {
      postedLabel: `${monthShort} ${year}`,
      recencyScore: year >= currentYear ? 84 : 52,
    };
  }

  if (/\b202[0-4]\b/.test(combined)) {
    return { postedLabel: "Archive Listing", recencyScore: 20 };
  }

  if (timeRange === "month") {
    return { postedLabel: "Recent (30d)", recencyScore: 78 };
  }

  return { postedLabel: "Active Listing", recencyScore: 52 };
}

function buildSearchQuery(input: SearchRolesInput): string {
  const rolePart = input.query.trim();
  const locationPart = input.location.trim();

  if (input.relaxConstraints) {
    const scopeTerms =
      '(internship OR "entry level" OR junior OR hiring OR careers OR "software engineer" OR remote)';
    return locationPart.length > 0
      ? `${rolePart} ${locationPart} OR remote ${scopeTerms}`
      : `${rolePart} ${scopeTerms}`;
  }

  const baseTerms = "(internship OR intern OR hiring OR careers)";
  return locationPart.length > 0
    ? `${rolePart} ${locationPart} ${baseTerms}`
    : `${rolePart} ${baseTerms}`;
}

function normalizeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

async function queryTavily(params: {
  apiKey: string;
  query: string;
  maxResults: number;
  timeRange: "month" | "year";
  includeDomains?: string[];
  excludeDomains?: string[];
}): Promise<TavilyRoleHit[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, TAVILY_TIMEOUT_MS);

  let response: Response;
  try {
    const bodyPayload: Record<string, unknown> = {
      api_key: params.apiKey,
      query: params.query,
      search_depth: "basic",
      time_range: params.timeRange,
      max_results: params.maxResults,
      include_answer: false,
    };

    if (params.includeDomains && params.includeDomains.length > 0) {
      bodyPayload.include_domains = params.includeDomains;
    }
    if (params.excludeDomains && params.excludeDomains.length > 0) {
      bodyPayload.exclude_domains = params.excludeDomains;
    }

    response = await fetch(TAVILY_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ToolTimeoutError("Tavily search timed out", "Tavily Search");
    }
    throw new AppError("Failed to reach Tavily search service", {
      code: "TAVILY_NETWORK_ERROR",
      statusCode: 502,
      recoverable: true,
      toolName: "Tavily Search",
    });
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 429) {
    throw new RateLimitError("Tavily rate limit reached", "Tavily Search");
  }

  if (!response.ok) {
    throw new AppError(
      `Tavily search failed with HTTP status ${response.status}`,
      {
        code: "TAVILY_API_ERROR",
        statusCode: response.status >= 500 ? 502 : response.status,
        recoverable: true,
        toolName: "Tavily Search",
      }
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    throw new AppError("Tavily search returned invalid JSON", {
      code: "TAVILY_INVALID_RESPONSE",
      statusCode: 502,
      recoverable: true,
      toolName: "Tavily Search",
    });
  }

  const parsed = TavilyApiResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new AppError("Tavily search response failed schema validation", {
      code: "TAVILY_SCHEMA_ERROR",
      statusCode: 502,
      recoverable: true,
      toolName: "Tavily Search",
    });
  }

  const normalizedHits: TavilyRoleHit[] = [];

  for (const item of parsed.data.results) {
    const validUrl = normalizeHttpUrl(item.url);
    if (!validUrl) {
      continue;
    }

    const cleanedTitle = item.title.trim();
    if (isBlockedOrNoiseHit(validUrl, cleanedTitle)) {
      continue;
    }

    const cleanedContent = item.content.replace(/\s+/g, " ").trim();
    const { sourceDomain, sourceBadge, isTrustedSource } =
      classifySourceDomain(validUrl);
    const { postedLabel, recencyScore } = extractRecencyInfo(
      cleanedTitle,
      cleanedContent,
      item.published_date,
      params.timeRange
    );

    normalizedHits.push({
      title: cleanedTitle.length > 0 ? cleanedTitle : sourceDomain,
      url: validUrl,
      content: cleanedContent,
      score: Number.isFinite(item.score)
        ? Math.min(1, Math.max(0, item.score))
        : 0,
      sourceDomain,
      sourceBadge,
      isTrustedSource,
      postedLabel,
      recencyScore,
    });
  }

  return normalizedHits;
}

export async function searchRoles(
  input: SearchRolesInput
): Promise<TavilyRoleHit[]> {
  if (input.query.trim().length === 0) {
    throw new ValidationError(
      "Search query cannot be empty.",
      "Tavily Search"
    );
  }

  const rawApiKey = process.env.TAVILY_API_KEY;
  if (!isConfiguredSecret(rawApiKey)) {
    throw new MissingConfigError(
      "TAVILY_API_KEY is missing or unconfigured.",
      "Tavily Search"
    );
  }

  const apiKey = rawApiKey.trim();
  const boundedMaxResults = Math.min(
    Math.max(Math.trunc(input.maxResults ?? 8), 5),
    10
  );
  const searchQuery = buildSearchQuery(input);
  const primaryTimeRange = input.relaxConstraints ? "year" : "month";

  const seenUrls = new Set<string>();
  const combinedHits: TavilyRoleHit[] = [];

  const appendUniqueHits = (hits: TavilyRoleHit[]) => {
    for (const hit of hits) {
      if (!seenUrls.has(hit.url)) {
        seenUrls.add(hit.url);
        combinedHits.push(hit);
      }
    }
  };

  // Tier 1: Trusted career portals & official ATS platforms within freshness window
  const trustedHits = await queryTavily({
    apiKey,
    query: searchQuery,
    maxResults: boundedMaxResults,
    timeRange: primaryTimeRange,
    includeDomains: TRUSTED_CAREER_DOMAINS,
  });
  appendUniqueHits(trustedHits);

  // Tier 2: Supplement with broad clean web career pages (still blocking spam/social/SEO farms)
  if (combinedHits.length < 3) {
    const cleanWebHits = await queryTavily({
      apiKey,
      query: searchQuery,
      maxResults: boundedMaxResults,
      timeRange: primaryTimeRange,
      excludeDomains: BLOCKED_NOISE_DOMAINS,
    });
    appendUniqueHits(cleanWebHits);
  }

  if (combinedHits.length === 0) {
    throw new EmptyResultError(
      "No recent legitimate openings matched the search criteria",
      "Tavily Search"
    );
  }

  // Sort hits strictly in priority order: trusted sources & freshest postings first
  combinedHits.sort((a, b) => {
    const scoreA =
      (a.isTrustedSource ? 25 : 0) + a.recencyScore * 0.55 + a.score * 20;
    const scoreB =
      (b.isTrustedSource ? 25 : 0) + b.recencyScore * 0.55 + b.score * 20;
    return scoreB - scoreA;
  });

  return combinedHits.slice(0, 10);
}
