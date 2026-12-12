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
}

const TavilyRawResultSchema = z.object({
  title: z.string().optional().default(""),
  url: z.string().optional().default(""),
  content: z.string().optional().default(""),
  score: z.number().optional().default(0),
});

const TavilyApiResponseSchema = z.object({
  results: z.array(TavilyRawResultSchema).default([]),
});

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

  const baseTerms = "(internship OR hiring OR careers)";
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

  const boundedMaxResults = Math.min(
    Math.max(Math.trunc(input.maxResults ?? 6), 3),
    8
  );
  const searchQuery = buildSearchQuery(input);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, TAVILY_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(TAVILY_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        api_key: rawApiKey.trim(),
        query: searchQuery,
        search_depth: "basic",
        max_results: boundedMaxResults,
        include_answer: false,
      }),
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

  const seenUrls = new Set<string>();
  const normalizedHits: TavilyRoleHit[] = [];

  for (const item of parsed.data.results) {
    const validUrl = normalizeHttpUrl(item.url);
    if (!validUrl || seenUrls.has(validUrl)) {
      continue;
    }

    seenUrls.add(validUrl);
    const cleanedTitle = item.title.trim();
    const cleanedContent = item.content.replace(/\s+/g, " ").trim();
    const fallbackTitle = new URL(validUrl).hostname;

    normalizedHits.push({
      title: cleanedTitle.length > 0 ? cleanedTitle : fallbackTitle,
      url: validUrl,
      content: cleanedContent,
      score: Number.isFinite(item.score)
        ? Math.min(1, Math.max(0, item.score))
        : 0,
    });
  }

  if (normalizedHits.length === 0) {
    throw new EmptyResultError(
      "No live openings matched the search criteria",
      "Tavily Search"
    );
  }

  return normalizedHits;
}
