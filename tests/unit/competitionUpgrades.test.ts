import { afterEach, describe, expect, it, vi } from "vitest";
import { parseRequestIntent } from "@/lib/agent/planner";
import { auditRewrittenResumeBullets } from "@/lib/agent/truthGuard";
import { scoreRoleFit } from "@/lib/tools/scoreRoleFit";
import { assessRoleLegitimacy } from "@/lib/tools/assessLegitimacy";
import { verifyCompanyGithub } from "@/lib/tools/verifyCompanyGithub";
import {
  DEFAULT_SESSION_MEMORY,
  recordSeenRoleUrls,
  saveWatchlistRule,
  deleteWatchlistRule,
} from "@/lib/storage/memory";

describe("Ghost-Job & Scam Reality Check (assessRoleLegitimacy)", () => {
  it("flags upfront fee / scam language as high risk", () => {
    const result = assessRoleLegitimacy({
      company: "QuickHire",
      roleTitle: "Software Intern",
      summary: "Pay a registration fee of Rs. 999 for certificate fee and guaranteed placement.",
      sourceUrl: "https://unknown-site.example.com/intern",
      isTrustedSource: false,
      recencyScore: 60,
      githubVerified: false,
    });
    expect(result.riskLevel).toBe("high");
    expect(result.label).toContain("Scam");
    expect(result.signals.some((s) => s.toLowerCase().includes("red flag"))).toBe(true);
  });

  it("marks fresh trusted active GitHub org listings as low risk", () => {
    const result = assessRoleLegitimacy({
      company: "Acme Labs",
      roleTitle: "Python Backend Intern",
      summary: "Work on FastAPI backend services and PostgreSQL.",
      sourceUrl: "https://jobs.lever.co/acme/intern",
      isTrustedSource: true,
      recencyScore: 90,
      postedLabel: "2 days ago",
      githubVerified: true,
      githubActivitySummary: "18 public repos • Active this month",
    });
    expect(result.riskLevel).toBe("low");
    expect(result.label).toBe("Verified Active Signal");
    expect(result.score).toBeGreaterThanOrEqual(80);
  });

  it("warns on internship title with multi-year experience requirement", () => {
    const result = assessRoleLegitimacy({
      company: "SlowCorp",
      roleTitle: "Backend Developer Intern",
      summary: "Requires 5+ years of production Java experience.",
      sourceUrl: "https://example.com/job",
      isTrustedSource: false,
      recencyScore: 30,
      githubVerified: false,
    });
    expect(result.riskLevel).not.toBe("low");
    expect(
      result.signals.some((s) => s.toLowerCase().includes("multi-year"))
    ).toBe(true);
  });
});

describe("Truth-Checked Resume Rewriter Guardrail (auditRewrittenResumeBullets)", () => {
  it("allows clean factual rewrites using verified source skills", () => {
    const audit = auditRewrittenResumeBullets({
      sourceResumeText: "Built REST APIs using Python, FastAPI, and PostgreSQL for student lab projects.",
      userSkills: ["Python", "FastAPI", "PostgreSQL"],
      roleTargetKeywords: ["Python", "FastAPI", "Docker"],
      bullets: [
        {
          original: "Built REST APIs using Python, FastAPI, and PostgreSQL for student lab projects.",
          rewritten: "Engineered reliable Python and FastAPI REST APIs backed by PostgreSQL for student lab systems.",
          rationale: "Strengthened action verb while preserving facts.",
        },
      ],
    });
    expect(audit.truthAuditPassed).toBe(true);
    expect(audit.sanitizedClaimsCount).toBe(0);
    expect(audit.diffs[0]?.rewritten).toContain("Engineered reliable Python");
  });

  it("blocks invented skills and fabricated numeric metrics", () => {
    const audit = auditRewrittenResumeBullets({
      sourceResumeText: "Built a React dashboard using TypeScript and SQL.",
      userSkills: ["React", "TypeScript", "SQL"],
      roleTargetKeywords: ["React", "Kubernetes"],
      bullets: [
        {
          original: "Built a React dashboard using TypeScript and SQL.",
          rewritten: "Scaled a React and Kubernetes dashboard cutting latency by 65% for 10000 users.",
          rationale: "Attempted exaggeration.",
        },
      ],
    });
    expect(audit.truthAuditPassed).toBe(false);
    expect(audit.sanitizedClaimsCount).toBeGreaterThanOrEqual(2);
    expect(audit.diffs[0]?.rewritten).toBe(
      "Built a React dashboard using TypeScript and SQL."
    );
    expect(audit.diffs[0]?.flaggedRemovedTerms).toContain("Kubernetes");
  });
});

describe("verifyCompanyGithub deep repo and open issue signals", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("captures top active repositories and open issues while filtering PRs", async () => {
    const recentIso = new Date().toISOString();
    const fetchMock = vi.fn(async (url: string | URL) => {
      const urlStr = String(url);
      if (urlStr.includes("/search/users")) {
        return new Response(
          JSON.stringify({
            items: [{ login: "acmelabs", html_url: "https://github.com/acmelabs" }],
          }),
          { status: 200 }
        );
      }
      if (urlStr.includes("/issues?")) {
        return new Response(
          JSON.stringify([
            {
              title: "Add pagination to GET /jobs",
              html_url: "https://github.com/acmelabs/api-core/issues/12",
              labels: [{ name: "good first issue" }],
            },
            {
              title: "Refactor middleware PR",
              html_url: "https://github.com/acmelabs/api-core/pull/15",
              pull_request: { url: "https://api.github.com/..." },
            },
          ]),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify([
          {
            name: "api-core",
            html_url: "https://github.com/acmelabs/api-core",
            description: "Core backend service",
            language: "Python",
            stargazers_count: 42,
            open_issues_count: 3,
            pushed_at: recentIso,
            archived: false,
          },
        ]),
        { status: 200 }
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await verifyCompanyGithub("AcmeLabs");
    expect(res.githubVerified).toBe(true);
    expect(res.githubTopRepos?.[0]?.name).toBe("api-core");
    expect(res.githubOpenIssues).toHaveLength(1);
    expect(res.githubOpenIssues?.[0]?.title).toBe("Add pagination to GET /jobs");
  });
});

describe("Auto-Scout Watchlist & net-new URL tracking", () => {
  it("tracks newly discovered URLs and manages watchlist rules", () => {
    const first = recordSeenRoleUrls(DEFAULT_SESSION_MEMORY, [
      "https://example.com/job-1",
    ]);
    expect(first.newUrls.has("https://example.com/job-1")).toBe(true);

    const second = recordSeenRoleUrls(first.updated, [
      "https://example.com/job-1",
      "https://example.com/job-2",
    ]);
    expect(second.newUrls.has("https://example.com/job-1")).toBe(false);
    expect(second.newUrls.has("https://example.com/job-2")).toBe(true);

    const withRule = saveWatchlistRule(second.updated, {
      id: "watch-1",
      label: "Python Bengaluru",
      prompt: "Find Python backend internships in Bengaluru",
      language: "en",
      lastRunAt: null,
      lastNewCount: 1,
    });
    expect(withRule.watchlist).toHaveLength(1);

    const removed = deleteWatchlistRule(withRule, "watch-1");
    expect(removed.watchlist).toHaveLength(0);
  });
});

describe("Planner clarification guard & onsite/remote fit scoring accuracy", () => {
  it("deterministically requests clarification for vague prompts without hitting an LLM", async () => {
    const res = await parseRequestIntent({
      prompt: "help me find something",
      language: "en",
      tone: "concise",
      workArrangement: "any",
      experienceLevel: "any",
      relaxConstraints: false,
    });
    expect(res.intent.needsClarification).toBe(true);
    expect(res.intent.suggestedRefinements.length).toBeGreaterThanOrEqual(2);
    expect(res.modelUsed).toBe("deterministic-planner-guard");
  });

  it("does not award full location points to a remote role when user requested onsite", () => {
    const scored = scoreRoleFit({
      userSkills: ["Python", "SQL"],
      roleText: "Python Backend Intern using SQL",
      roleLocation: "Remote",
      preferredLocation: "Bengaluru",
      roleArrangement: "remote",
      preferredArrangement: "onsite",
      githubTopLanguages: [],
      githubVerified: false,
    });
    expect(scored.breakdown.locationScore).toBe(4);
    expect(scored.fitScore).toBe(
      scored.breakdown.skillScore +
        scored.breakdown.githubScore +
        scored.breakdown.locationScore
    );
  });
});
