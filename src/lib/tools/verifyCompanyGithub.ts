import { z } from "zod";
import { isConfiguredSecret } from "@/lib/config/models";

const GITHUB_API_BASE = "https://api.github.com";
const ORG_SEARCH_TIMEOUT_MS = 6000;
const ORG_REPOS_TIMEOUT_MS = 5000;

export interface GithubVerificationResult {
  githubVerified: boolean;
  githubOrg: string | null;
  githubOrgName?: string;
  githubTopLanguages: string[];
  repoCount: number;
  githubActivitySummary?: string;
  verificationEvidence: string;
}

const UNVERIFIED_RESULT: GithubVerificationResult = {
  githubVerified: false,
  githubOrg: null,
  githubTopLanguages: [],
  repoCount: 0,
  verificationEvidence: "No confirmed public GitHub organization match.",
};

const GithubOrgSearchSchema = z.object({
  items: z
    .array(
      z.object({
        login: z.string().min(1),
        html_url: z.string().url().optional(),
      })
    )
    .default([]),
});

const GithubOrgDetailSchema = z.object({
  login: z.string().min(1),
  name: z.string().nullable().optional(),
  blog: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  html_url: z.string().url().optional(),
  public_repos: z.number().int().nonnegative().optional(),
});

const GithubRepoListSchema = z.array(
  z.object({
    language: z.string().nullable().optional(),
    pushed_at: z.string().nullable().optional(),
  })
);

function formatGithubActivitySummary(
  repoCount: number,
  repos: ReadonlyArray<{ pushed_at?: string | null }>
): string | undefined {
  let latestMs = 0;
  for (const repo of repos) {
    if (!repo.pushed_at) {
      continue;
    }
    const ms = Date.parse(repo.pushed_at);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
    }
  }

  const repoPart =
    repoCount > 0 ? `${repoCount} public repo${repoCount === 1 ? "" : "s"}` : "Public org";

  if (latestMs === 0) {
    return repoPart;
  }

  const ageDays = Math.max(
    0,
    Math.floor((Date.now() - latestMs) / (1000 * 60 * 60 * 24))
  );
  if (ageDays <= 30) {
    return `${repoPart} • Active this month`;
  }
  if (ageDays <= 180) {
    return `${repoPart} • Updated recently`;
  }
  const pushedYear = new Date(latestMs).getUTCFullYear();
  return `${repoPart} • Last push ${pushedYear}`;
}

const SUFFIX_REGEX =
  /\b(pvt|private|ltd|limited|llp|llc|inc|incorporated|corp|corporation|co|technologies|technology|tech|solutions|software|systems|labs|services|global|group|india)\b/gi;

const AGGREGATOR_NAMES = new Set([
  "internshala",
  "linkedin",
  "naukri",
  "indeed",
  "unstop",
  "wellfound",
  "angellist",
  "glassdoor",
  "foundit",
  "monster",
  "shine",
  "timesjobs",
  "freshersworld",
  "simplyhired",
  "ziprecruiter",
  "cutshort",
  "instahyre",
  "hirist",
  "remotive",
  "weworkremotely",
]);

function sanitizeCompanyName(companyName: string): string {
  const strippedPunctuation = companyName
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (strippedPunctuation.length === 0) {
    return "";
  }

  const withoutSuffixes = strippedPunctuation
    .replace(SUFFIX_REGEX, " ")
    .replace(/\s+/g, " ")
    .trim();

  return withoutSuffixes.length > 0 ? withoutSuffixes : strippedPunctuation;
}

function buildGithubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": "RoleScout-AI-Agent",
    Accept: "application/vnd.github+json",
  };

  const token = process.env.GITHUB_TOKEN;
  if (isConfiguredSecret(token)) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }

  return headers;
}

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string>,
  timeoutMs: number
): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as unknown;
  } finally {
    clearTimeout(timeoutId);
  }
}

function rankTopLanguages(
  repos: ReadonlyArray<{ language?: string | null }>
): string[] {
  const counts = new Map<string, number>();

  for (const repo of repos) {
    const lang = repo.language?.trim();
    if (!lang) {
      continue;
    }
    counts.set(lang, (counts.get(lang) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([language]) => language);
}

function normalizeAlnum(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function extractBlogHostLabel(rawBlog: string | null | undefined): string {
  if (!rawBlog || rawBlog.trim().length === 0) {
    return "";
  }
  const trimmed = rawBlog.trim();
  const withProto = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const host = new URL(withProto).hostname.toLowerCase().replace(/^www\./, "");
    const primaryLabel = host.split(".")[0] ?? "";
    return normalizeAlnum(primaryLabel);
  } catch {
    return "";
  }
}

export async function verifyCompanyGithub(
  companyName: string
): Promise<GithubVerificationResult> {
  const cleanName = sanitizeCompanyName(companyName);
  if (cleanName.length === 0) {
    return UNVERIFIED_RESULT;
  }

  const normalizedTarget = normalizeAlnum(cleanName);
  const fullNormalized = normalizeAlnum(companyName);
  if (normalizedTarget.length < 2 || AGGREGATOR_NAMES.has(normalizedTarget)) {
    return UNVERIFIED_RESULT;
  }

  const headers = buildGithubHeaders();

  try {
    const searchUrl = `${GITHUB_API_BASE}/search/users?q=${encodeURIComponent(
      cleanName
    )}+type:org&per_page=5`;
    const searchRaw = await fetchJsonWithTimeout(
      searchUrl,
      headers,
      ORG_SEARCH_TIMEOUT_MS
    );

    if (!searchRaw) {
      return UNVERIFIED_RESULT;
    }

    const parsedSearch = GithubOrgSearchSchema.safeParse(searchRaw);
    if (!parsedSearch.success || parsedSearch.data.items.length === 0) {
      return UNVERIFIED_RESULT;
    }

    // Strict exact organization handle match first (either base company name or full company slug)
    let confirmedLogin: string | null = null;
    let confirmedUrl: string | null = null;
    let confirmedOrgName: string | undefined;
    let confirmedPublicRepos = 0;

    const exactCandidate = parsedSearch.data.items.find((item) => {
      const loginNorm = normalizeAlnum(item.login);
      return loginNorm === normalizedTarget || loginNorm === fullNormalized;
    });

    if (exactCandidate) {
      confirmedLogin = exactCandidate.login;
      confirmedUrl =
        exactCandidate.html_url ??
        `https://github.com/${encodeURIComponent(exactCandidate.login)}`;
    } else {
      // Check top 2 search candidates via /orgs/{login} metadata and confirm display name / domain match.
      // Never mark an approximate prefix-only match as verified without metadata corroboration.
      const fallbackCandidates = parsedSearch.data.items.slice(0, 2);
      for (const item of fallbackCandidates) {
        const detailRaw = await fetchJsonWithTimeout(
          `${GITHUB_API_BASE}/orgs/${encodeURIComponent(item.login)}`,
          headers,
          ORG_REPOS_TIMEOUT_MS
        );
        const parsedDetail = GithubOrgDetailSchema.safeParse(detailRaw);
        if (!parsedDetail.success) {
          continue;
        }
        const orgDisplayNorm = normalizeAlnum(parsedDetail.data.name ?? "");
        const blogHostLabel = extractBlogHostLabel(parsedDetail.data.blog);
        const matchesDisplayName =
          orgDisplayNorm.length >= 3 &&
          (orgDisplayNorm === normalizedTarget ||
            orgDisplayNorm === fullNormalized);
        const matchesBlogDomain =
          normalizedTarget.length >= 4 &&
          (blogHostLabel === normalizedTarget ||
            blogHostLabel === fullNormalized);

        if (matchesDisplayName || matchesBlogDomain) {
          confirmedLogin = parsedDetail.data.login;
          confirmedUrl =
            parsedDetail.data.html_url ??
            `https://github.com/${encodeURIComponent(parsedDetail.data.login)}`;
          confirmedOrgName = parsedDetail.data.name ?? undefined;
          confirmedPublicRepos = parsedDetail.data.public_repos ?? 0;
          break;
        }
      }
    }

    if (!confirmedLogin || !confirmedUrl) {
      return {
        ...UNVERIFIED_RESULT,
        verificationEvidence: `No exact GitHub organization confirmed for "${cleanName}".`,
      };
    }

    const reposUrl = `${GITHUB_API_BASE}/orgs/${encodeURIComponent(
      confirmedLogin
    )}/repos?sort=updated&per_page=6`;
    const reposRaw = await fetchJsonWithTimeout(
      reposUrl,
      headers,
      ORG_REPOS_TIMEOUT_MS
    );

    if (!reposRaw) {
      return {
        githubVerified: true,
        githubOrg: confirmedUrl,
        githubOrgName: confirmedOrgName,
        githubTopLanguages: [],
        repoCount: confirmedPublicRepos,
        verificationEvidence: `Confirmed GitHub organization @${confirmedLogin}.`,
      };
    }

    const parsedRepos = GithubRepoListSchema.safeParse(reposRaw);
    if (!parsedRepos.success) {
      return {
        githubVerified: true,
        githubOrg: confirmedUrl,
        githubOrgName: confirmedOrgName,
        githubTopLanguages: [],
        repoCount: confirmedPublicRepos,
        verificationEvidence: `Confirmed GitHub organization @${confirmedLogin}.`,
      };
    }

    const topLanguages = rankTopLanguages(parsedRepos.data);
    const finalRepoCount = Math.max(
      confirmedPublicRepos,
      parsedRepos.data.length
    );
    const activitySummary = formatGithubActivitySummary(
      finalRepoCount,
      parsedRepos.data
    );

    return {
      githubVerified: true,
      githubOrg: confirmedUrl,
      githubOrgName: confirmedOrgName,
      githubTopLanguages: topLanguages,
      repoCount: finalRepoCount,
      githubActivitySummary: activitySummary,
      verificationEvidence:
        topLanguages.length > 0
          ? `Confirmed GitHub org @${confirmedLogin} (${topLanguages.slice(0, 3).join(", ")} • ${activitySummary ?? `${finalRepoCount} public repos`}).`
          : `Confirmed GitHub org @${confirmedLogin} (${activitySummary ?? `${finalRepoCount} public repos`}).`,
    };
  } catch {
    return UNVERIFIED_RESULT;
  }
}
