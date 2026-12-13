import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyCompanyGithub } from "@/lib/tools/verifyCompanyGithub";

describe("verifyCompanyGithub organization verification", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("verifies an exact GitHub organization slug and ranks languages by repo frequency", async () => {
    const fetchMock = vi.fn(async (url: string | URL) => {
      const urlStr = String(url);
      if (urlStr.includes("/search/users")) {
        return new Response(
          JSON.stringify({
            items: [{ login: "enterpret", html_url: "https://github.com/enterpret" }],
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify([
          { language: "Python" },
          { language: "TypeScript" },
          { language: "Python" },
          { language: "Go" },
        ]),
        { status: 200 }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await verifyCompanyGithub("Enterpret");
    expect(res.githubVerified).toBe(true);
    expect(res.githubOrg).toBe("https://github.com/enterpret");
    expect(res.githubTopLanguages).toEqual(["Python", "Go", "TypeScript"]);
    expect(res.repoCount).toBe(4);
  });

  it("rejects approximate prefix-only matches without org metadata confirmation", async () => {
    const fetchMock = vi.fn(async (url: string | URL) => {
      const urlStr = String(url);
      if (urlStr.includes("/search/users")) {
        return new Response(
          JSON.stringify({
            items: [
              { login: "sap", html_url: "https://github.com/sap" },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          login: "sap",
          name: "SAP SE",
          blog: "https://sap.com",
        }),
        { status: 200 }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await verifyCompanyGithub("Sapphire Robotics");
    expect(res.githubVerified).toBe(false);
    expect(res.githubOrg).toBeNull();
  });

  it("never verifies aggregator names such as LinkedIn or Wellfound", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await verifyCompanyGithub("LinkedIn");
    expect(res.githubVerified).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects substring blog matches like Convin vs convince-project.org", async () => {
    const fetchMock = vi.fn(async (url: string | URL) => {
      const urlStr = String(url);
      if (urlStr.includes("/search/users")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                login: "convince-project",
                html_url: "https://github.com/convince-project",
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          login: "convince-project",
          name: "CONVINCE Project",
          blog: "https://convince-project.org",
        }),
        { status: 200 }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await verifyCompanyGithub("Convin");
    expect(res.githubVerified).toBe(false);
    expect(res.githubOrg).toBeNull();
  });

  it("fails safely on GitHub rate limit (403/429)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("rate limited", { status: 403 }))
    );

    const res = await verifyCompanyGithub("Acme Corp");
    expect(res.githubVerified).toBe(false);
    expect(res.githubTopLanguages).toEqual([]);
  });

  it("formats githubActivitySummary freshness when pushed_at is recent", async () => {
    const recentIso = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const fetchMock = vi.fn(async (url: string | URL) => {
      const urlStr = String(url);
      if (urlStr.includes("/search/users")) {
        return new Response(
          JSON.stringify({
            items: [{ login: "enterpret", html_url: "https://github.com/enterpret" }],
          }),
          { status: 200 }
        );
      }
      if (urlStr.endsWith("/orgs/enterpret")) {
        return new Response(
          JSON.stringify({
            login: "enterpret",
            name: "Enterpret",
            public_repos: 18,
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify([
          { language: "Python", pushed_at: recentIso },
          { language: "TypeScript", pushed_at: recentIso },
        ]),
        { status: 200 }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await verifyCompanyGithub("Enterpret");
    expect(res.githubVerified).toBe(true);
    expect(res.githubActivitySummary).toBe("2 public repos • Active this month");
  });
});
