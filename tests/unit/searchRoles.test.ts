import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EmptyResultError, RateLimitError, ToolTimeoutError } from "@/lib/errors";
import { searchRoles } from "@/lib/tools/searchRoles";

describe("searchRoles Tavily discovery & legitimacy filter", () => {
  const originalKey = process.env.TAVILY_API_KEY;

  beforeEach(() => {
    process.env.TAVILY_API_KEY = "tvly-test-valid-key-placeholder";
  });

  afterEach(() => {
    process.env.TAVILY_API_KEY = originalKey;
    vi.restoreAllMocks();
  });

  it("filters blocked social/spam domains, drops invalid URLs, deduplicates, and prioritizes trusted sources", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            results: [
              {
                title: "Reel Hiring Alert!",
                url: "https://www.instagram.com/reel/abc123",
                content: "Hiring Python interns",
                score: 0.99,
              },
              {
                title: "Javascript:alert(1)",
                url: "javascript:alert(1)",
                content: "Invalid url",
                score: 0.99,
              },
              {
                title: "1240 Python Internships in Bengaluru | JobGrin",
                url: "https://jobgrin.co.in/python-intern-jobs",
                content: "Directory page",
                score: 0.95,
              },
              {
                title: "Backend Intern at Acme • Wellfound",
                url: "https://wellfound.com/jobs/123-backend-intern",
                content: "Posted 2 days ago. Build Python APIs.",
                score: 0.8,
              },
              {
                title: "Duplicate Wellfound Entry",
                url: "https://wellfound.com/jobs/123-backend-intern",
                content: "Duplicate",
                score: 0.7,
              },
            ],
          }),
          { status: 200 }
        )
      )
    );

    const hits = await searchRoles({
      query: "Python Backend Intern",
      location: "Bengaluru",
      maxResults: 6,
    });

    expect(hits).toHaveLength(1);
    expect(hits[0]?.url).toBe("https://wellfound.com/jobs/123-backend-intern");
    expect(hits[0]?.sourceBadge).toBe("Wellfound");
    expect(hits[0]?.isTrustedSource).toBe(true);
    expect(hits[0]?.postedLabel).toBe("2d ago");
  });

  it("throws RateLimitError on HTTP 429", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("too many", { status: 429 }))
    );

    await expect(
      searchRoles({ query: "Python", location: "Bengaluru" })
    ).rejects.toBeInstanceOf(RateLimitError);
  });

  it("throws EmptyResultError when only blocked/spam hits are returned", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            results: [
              {
                title: "Instagram post",
                url: "https://instagram.com/p/123",
                content: "Intern",
                score: 0.8,
              },
            ],
          }),
          { status: 200 }
        )
      )
    );

    await expect(
      searchRoles({ query: "Python", location: "Bengaluru" })
    ).rejects.toBeInstanceOf(EmptyResultError);
  });

  it("throws ToolTimeoutError when fetch aborts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        const err = new Error("aborted");
        err.name = "AbortError";
        throw err;
      })
    );

    await expect(
      searchRoles({ query: "Python", location: "Bengaluru" })
    ).rejects.toBeInstanceOf(ToolTimeoutError);
  });
});
