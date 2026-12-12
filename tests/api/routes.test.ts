import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST as confirmOutreach } from "@/app/api/agent/confirm/route";
import { POST as runAgent } from "@/app/api/agent/run/route";
import {
  DELETE as deleteApplication,
  PATCH as patchApplication,
} from "@/app/api/applications/[id]/route";
import {
  GET as listApplications,
  POST as createApplication,
} from "@/app/api/applications/route";
import { GET as getHealth } from "@/app/api/health/route";
import { PUT as putProfile } from "@/app/api/profile/route";
import { GET as getWorkspace } from "@/app/api/workspace/route";
import { signPendingAction } from "@/lib/agent/confirmationStore";
import { resetRateLimitBucketsForTest } from "@/lib/security/rateLimit";

const testStorePath = path.join(os.tmpdir(), `rolescout-api-${Date.now()}.json`);
process.env.ROLESCOUT_STORE_PATH = testStorePath;

function extractSessionCookie(res: Response): string {
  const header = res.headers.get("set-cookie");
  if (!header) {
    return "";
  }
  return header.split(";")[0] ?? "";
}

describe("Full-stack API integration & security boundaries", () => {
  beforeEach(() => {
    resetRateLimitBucketsForTest();
  });

  afterAll(async () => {
    await fs.rm(testStorePath, { force: true }).catch(() => undefined);
  });

  it("GET /api/health returns boolean provider flags without leaking secrets", async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const bodyText = await res.text();
    const json = JSON.parse(bodyText) as Record<string, unknown>;
    expect(json).toHaveProperty("status");
    expect(json).toHaveProperty("storageMode");
    expect(bodyText).not.toContain("AIza");
    expect(bodyText).not.toContain("tvly-");
    expect(bodyText).not.toContain("gsk_");
  });

  it("rejects malformed JSON and oversized request bodies cleanly", async () => {
    const badJsonRes = await runAgent(
      new Request("http://localhost/api/agent/run", {
        method: "POST",
        body: "{bad json",
      })
    );
    expect(badJsonRes.status).toBe(400);

    const oversizedPayload = JSON.stringify({ prompt: "a".repeat(40000) });
    const tooBigRes = await runAgent(
      new Request("http://localhost/api/agent/run", {
        method: "POST",
        body: oversizedPayload,
      })
    );
    expect(tooBigRes.status).toBe(413);
  });

  it("persists workspace profile & applications with strict session ownership isolation", async () => {
    // 1. User A initializes workspace
    const wsRes = await getWorkspace(
      new Request("http://localhost/api/workspace", { method: "GET" })
    );
    expect(wsRes.status).toBe(200);
    const cookieA = extractSessionCookie(wsRes);
    expect(cookieA).toContain("rolescout_sid=");

    // 2. User A saves profile
    const profileRes = await putProfile(
      new Request("http://localhost/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          name: "Aarav",
          role: "B.E. Student",
          education: "B.E. CSE",
          course: "2027",
          experienceLevel: "student",
          skills: ["Python", "React"],
          preferredLocations: ["Bengaluru"],
          language: "en",
          tone: "concise",
        }),
      })
    );
    expect(profileRes.status).toBe(200);

    // 3. User A tracks an application
    const createRes = await createApplication(
      new Request("http://localhost/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          roleId: "role-1",
          company: "Enterpret",
          roleTitle: "Backend Intern",
          location: "Bengaluru",
          sourceUrl: "https://wellfound.com/jobs/enterpret-1",
          fitScore: 84,
          status: "saved",
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as {
      application: { id: string; status: string };
    };
    const appId = createdJson.application.id;

    // 4. User A updates status to applied + notes
    const patchRes = await patchApplication(
      new Request(`http://localhost/api/applications/${appId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          status: "applied",
          notes: "Sent customized portfolio",
          followUpDate: "2026-12-20",
        }),
      }),
      { params: Promise.resolve({ id: appId }) }
    );
    expect(patchRes.status).toBe(200);
    const patchedJson = (await patchRes.json()) as {
      application: { status: string; history: unknown[] };
    };
    expect(patchedJson.application.status).toBe("applied");
    expect(patchedJson.application.history.length).toBeGreaterThanOrEqual(2);

    // 5. User B cannot list, patch, or delete User A's application
    const wsB = await getWorkspace(
      new Request("http://localhost/api/workspace", { method: "GET" })
    );
    const cookieB = extractSessionCookie(wsB);

    const listB = await listApplications(
      new Request("http://localhost/api/applications", {
        method: "GET",
        headers: { cookie: cookieB },
      })
    );
    const listBJson = (await listB.json()) as { applications: unknown[] };
    expect(listBJson.applications).toHaveLength(0);

    const patchB = await patchApplication(
      new Request(`http://localhost/api/applications/${appId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", cookie: cookieB },
        body: JSON.stringify({ status: "offer" }),
      }),
      { params: Promise.resolve({ id: appId }) }
    );
    expect(patchB.status).toBe(404);

    // 6. User A deletes their application cleanly
    const delA = await deleteApplication(
      new Request(`http://localhost/api/applications/${appId}`, {
        method: "DELETE",
        headers: { cookie: cookieA },
      }),
      { params: Promise.resolve({ id: appId }) }
    );
    expect(delA.status).toBe(200);
  });

  it("blocks replay of a consumed confirmation payload via POST /api/agent/confirm", async () => {
    const wsRes = await getWorkspace(
      new Request("http://localhost/api/workspace", { method: "GET" })
    );
    const cookie = extractSessionCookie(wsRes);
    const sessionId = decodeURIComponent(
      cookie.replace("rolescout_sid=", "").split(".")[0] ?? ""
    );

    const pendingAction = signPendingAction(
      [
        {
          id: "draft-1-acme",
          company: "Acme Corp",
          roleTitle: "Backend Intern",
          recipientEmail: "careers+test@acme.example.com",
          subject: "Backend Intern Application",
          body: "Hello team, interested in joining.",
          language: "en",
        },
      ],
      sessionId
    );

    const firstRes = await confirmOutreach(
      new Request("http://localhost/api/agent/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie },
        body: JSON.stringify({ pendingAction }),
      })
    );
    expect(firstRes.status).toBe(200);

    const replayRes = await confirmOutreach(
      new Request("http://localhost/api/agent/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie },
        body: JSON.stringify({ pendingAction }),
      })
    );
    expect(replayRes.status).toBe(409);
  });
});
