import { z } from "zod";
import { isConfiguredSecret } from "@/lib/config/models";

const GITHUB_API_BASE = "https://api.github.com";
const ORG_SEARCH_TIMEOUT_MS = 6000;
const ORG_REPOS_TIMEOUT_MS = 5000;

export interface GithubVerificationResult {
  githubVerified: boolean;
  githubOrg: string | null;
  githubTopLanguages: string[];
  repoCount: number;
}

const UNVERIFIED_RESULT: GithubVerificationResult = {
  githubVerified: false,
  githubOrg: null,
  githubTopLanguages: [],
  repoCount: 0,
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

const GithubRepoListSchema = z.array(
  z.object({
    language: z.string().nullable().optional(),
  })
);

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

export async function verifyCompanyGithub(
  companyName: string
): Promise<GithubVerificationResult> {
  const cleanName = sanitizeCompanyName(companyName);
  if (cleanName.length === 0) {
    return UNVERIFIED_RESULT;
  }

  const normalizedTarget = cleanName.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (normalizedTarget.length < 2 || AGGREGATOR_NAMES.has(normalizedTarget)) {
    return UNVERIFIED_RESULT;
  }

  const headers = buildGithubHeaders();

  try {
    const searchUrl = `${GITHUB_API_BASE}/search/users?q=${encodeURIComponent(
      cleanName
    )}+type:org&per_page=3`;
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

    const bestMatch =
      parsedSearch.data.items.find(
        (item) =>
          item.login.toLowerCase().replace(/[^a-z0-9]/g, "") ===
          normalizedTarget
      ) ??
      parsedSearch.data.items.find((item) => {
        const loginNorm = item.login.toLowerCase().replace(/[^a-z0-9]/g, "");
        return (
          normalizedTarget.length >= 3 &&
          (loginNorm.startsWith(normalizedTarget) ||
            normalizedTarget.startsWith(loginNorm))
        );
      });

    if (!bestMatch) {
      return UNVERIFIED_RESULT;
    }

    const orgUrl =
      bestMatch.html_url ?? `https://github.com/${bestMatch.login}`;

    const reposUrl = `${GITHUB_API_BASE}/orgs/${encodeURIComponent(
      bestMatch.login
    )}/repos?sort=updated&per_page=5`;
    const reposRaw = await fetchJsonWithTimeout(
      reposUrl,
      headers,
      ORG_REPOS_TIMEOUT_MS
    );

    if (!reposRaw) {
      return {
        githubVerified: true,
        githubOrg: orgUrl,
        githubTopLanguages: [],
        repoCount: 0,
      };
    }

    const parsedRepos = GithubRepoListSchema.safeParse(reposRaw);
    if (!parsedRepos.success) {
      return {
        githubVerified: true,
        githubOrg: orgUrl,
        githubTopLanguages: [],
        repoCount: 0,
      };
    }

    return {
      githubVerified: true,
      githubOrg: orgUrl,
      githubTopLanguages: rankTopLanguages(parsedRepos.data),
      repoCount: parsedRepos.data.length,
    };
  } catch {
    return UNVERIFIED_RESULT;
  }
}
