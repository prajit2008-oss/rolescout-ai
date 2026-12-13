import { describe, expect, it, vi } from "vitest";
import { POST as runAgent } from "@/app/api/agent/run/route";
import { AgentRunResponseSchema, RoleResultSchema } from "@/lib/schemas/agent";
import {
  SAMPLE_RESUME_TEXT,
  SAMPLE_STUDENT_PROFILE,
  parseResumeFieldsFromText,
} from "@/lib/skills/resumeParser";
import { resetRateLimitBucketsForTest } from "@/lib/security/rateLimit";

describe("Resume parser, sample persona & tailored schema fields", () => {
  it("extracts skills, locations, name, role, and education from SAMPLE_RESUME_TEXT", () => {
    const parsed = parseResumeFieldsFromText(SAMPLE_RESUME_TEXT);
    expect(parsed.skills).toEqual(
      expect.arrayContaining(["Python", "TypeScript", "React", "FastAPI", "PostgreSQL", "Docker"])
    );
    expect(parsed.skills.length).toBeGreaterThanOrEqual(8);
    expect(parsed.preferredLocations).toEqual(
      expect.arrayContaining(["Bengaluru", "Chennai", "Remote"])
    );
    expect(parsed.name).toBe("Aarav Kumar");
    expect(parsed.education).toBeTruthy();
    expect(SAMPLE_STUDENT_PROFILE.skills.length).toBeGreaterThanOrEqual(10);
  });

  it("validates RoleResultSchema with optional githubActivitySummary and tailoredBullets", () => {
    const valid = RoleResultSchema.safeParse({
      id: "role-1",
      company: "Acme Labs",
      roleTitle: "Backend Intern",
      location: "Bengaluru",
      sourceUrl: "https://example.com/jobs/backend-intern",
      summary: "Python FastAPI internship working on API telemetry.",
      matchedSkills: ["Python", "FastAPI"],
      missingSkills: ["Kubernetes"],
      fitScore: 82,
      githubOrg: "https://github.com/acmelabs",
      githubTopLanguages: ["Python", "TypeScript"],
      githubVerified: true,
      githubActivitySummary: "12 public repos • Active this month",
      tailoredBullets: [
        "Lead with your Python and FastAPI project work and measurable test/API results.",
        "Highlight familiarity with PostgreSQL/Docker or prepare a quick starter exercise around Kubernetes.",
      ],
      confidence: "high",
      criticNote: "Verified live listing + active GitHub org.",
    });
    expect(valid.success).toBe(true);
  });
});

describe("POST /api/agent/run SSE streaming vs JSON mode compatibility", () => {
  it("streams progress and complete SSE events when Accept: text/event-stream is sent", async () => {
    resetRateLimitBucketsForTest();
    vi.resetModules();

    vi.doMock("@/lib/agent/orchestrator", () => ({
      runRoleScoutAgent: vi.fn(
        async (
          _req: unknown,
          options?: {
            onProgress?: (event: {
              plan: Array<{
                id: string;
                stepNumber: number;
                title: string;
                toolName: string;
                reason: string;
                status: "running" | "success" | "pending";
              }>;
              activeStep: number;
            }) => void;
          }
        ) => {
          options?.onProgress?.({
            plan: [
              {
                id: "step-1",
                stepNumber: 1,
                title: "Understand Request & Profile",
                toolName: "Goal Analysis",
                reason: "Extract role and location",
                status: "running",
              },
            ],
            activeStep: 1,
          });
          return {
            status: "failed_safely",
            providerUsed: "gemini-key-1",
            modelUsed: "gemini-3.5-flash-lite",
            fallbackTriggered: false,
            plan: [
              {
                id: "step-1",
                stepNumber: 1,
                title: "Understand Request & Profile",
                toolName: "Goal Analysis",
                reason: "Extract role and location",
                status: "success",
              },
            ],
            results: [],
            pendingAction: null,
            criticSummary: "Stopped safely cleanly.",
            failureReason: "No openings found in test stub.",
            recoverySuggestion: "Try broadening your search query.",
          };
        }
      ),
    }));

    const { POST: mockedRun } = await import("@/app/api/agent/run/route");
    const response = await mockedRun(
      new Request("http://localhost/api/agent/run", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream, application/json",
        },
        body: JSON.stringify({
          prompt: "Find Python backend internships in Bengaluru",
          language: "en",
          tone: "concise",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/event-stream");

    const text = await response.text();
    expect(text).toContain("event: progress");
    expect(text).toContain("event: complete");

    const completeMatch = text.match(/event: complete\ndata: (.+)\n\n/);
    expect(completeMatch?.[1]).toBeTruthy();
    const parsedComplete = AgentRunResponseSchema.safeParse(
      JSON.parse(completeMatch?.[1] ?? "{}")
    );
    expect(parsedComplete.success).toBe(true);

    vi.doUnmock("@/lib/agent/orchestrator");
    vi.resetModules();
  });

  it("still validates malformed JSON synchronously on default run route", async () => {
    resetRateLimitBucketsForTest();
    const res = await runAgent(
      new Request("http://localhost/api/agent/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad",
      })
    );
    expect(res.status).toBe(400);
  });
});
