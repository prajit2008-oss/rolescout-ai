import { describe, expect, it } from "vitest";
import {
  buildApplicationsPdfDocumentHtml,
  buildApplicationsTrackerCsv,
  buildFollowUpIcs,
  buildMarkdownSummary,
  buildRolesPdfDocumentHtml,
  buildTrackerCsv,
} from "@/lib/export/artifacts";
import { parseJsonSafely } from "@/lib/llm/client";
import type { RoleResult, TrackedApplication } from "@/lib/schemas/agent";

const SAMPLE_ROLE: RoleResult = {
  id: "role-1",
  company: "Zoho",
  roleTitle: "Python\nBackend Intern",
  location: "Chennai",
  workArrangement: "onsite",
  sourceUrl: "https://careers.zohocorp.com/jobs/python-intern?utm_source=test",
  sourceBadge: "Zoho Careers",
  postedLabel: "3 days ago",
  summary: "Work on scalable backend services.",
  matchedSkills: ["Python", "SQL"],
  missingSkills: ["Docker"],
  fitScore: 86,
  scoreBreakdown: { skillScore: 52, githubScore: 19, locationScore: 15 },
  githubOrg: "https://github.com/zoho",
  githubTopLanguages: ["Python", "Java"],
  githubVerified: true,
  verificationStatus: "verified_listing",
  priorityRank: 1,
  confidence: "high",
  criticNote: "=HYPERLINK(\"https://evil.example\") Safe note",
};

const SAMPLE_APP: TrackedApplication = {
  id: "app-1",
  roleId: "role-1",
  company: "Freshworks",
  roleTitle: "React Intern",
  location: "Chennai",
  workArrangement: "hybrid",
  sourceUrl: "https://www.freshworks.com/company/careers/123",
  sourceBadge: "Freshworks Careers",
  fitScore: 78,
  githubOrg: "https://github.com/freshworks",
  githubVerified: true,
  matchedSkills: ["React", "TypeScript"],
  missingSkills: ["GraphQL"],
  status: "applied",
  notes: "+cmd|' /C calc'!A0\nLine two",
  followUpDate: "2026-12-20",
  createdAt: "2026-12-12T10:00:00.000Z",
  updatedAt: "2026-12-12T10:00:00.000Z",
  history: [],
};

describe("CSV, PDF & ICS Export Alignment and Safety", () => {
  it("builds UTF-8 BOM RFC-4180 CSV with matching column counts and neutralized formulas", () => {
    const csv = buildTrackerCsv([SAMPLE_ROLE]);
    expect(csv.startsWith("\uFEFF")).toBe(true);

    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(lines.length).toBe(2);

    const headerCols = lines[0]!.split('","');
    const rowCols = lines[1]!.split('","');
    expect(headerCols.length).toBe(rowCols.length);
    // Embedded newline normalized so row stays single-line
    expect(lines[1]).toContain("Python Backend Intern");
    // Formula prefix neutralized with leading apostrophe
    expect(lines[1]).toContain('"\'=HYPERLINK');
  });

  it("normalizes newlines and formulas in Application Tracker CSV exports", () => {
    const csv = buildApplicationsTrackerCsv([SAMPLE_APP]);
    const lines = csv.slice(1).trimEnd().split("\r\n");
    expect(lines.length).toBe(2);
    expect(lines[1]).toContain('"\'+cmd');
    expect(lines[1]).toContain("Line two");
  });

  it("renders landscape fixed-layout PDF HTML with colgroup widths and clean host labels", () => {
    const rolesHtml = buildRolesPdfDocumentHtml(
      [SAMPLE_ROLE],
      "Aarav",
      "Dec 12, 2026"
    );
    expect(rolesHtml).toContain("@page { size: A4 landscape;");
    expect(rolesHtml).toContain("table-layout: fixed;");
    expect(rolesHtml).toContain("<colgroup>");
    expect(rolesHtml).toContain("View Posting &nearr;");
    expect(rolesHtml).toContain("careers.zohocorp.com");

    const trackerHtml = buildApplicationsPdfDocumentHtml(
      [SAMPLE_APP],
      "Aarav",
      "Dec 12, 2026"
    );
    expect(trackerHtml).toContain("Application Tracker Report");
    expect(trackerHtml).toContain("freshworks.com");
    expect(trackerHtml).toContain("APPLIED");
  });

  it("includes userName in follow-up ICS exports", () => {
    const ics = buildFollowUpIcs([SAMPLE_ROLE], "Aarav");
    expect(ics).toContain("Applicant: Aarav");
    expect(ics).toContain("BEGIN:VCALENDAR");
  });

  it("builds Markdown shortlist summary separating extracted facts and honest undated fallback", () => {
    const undatedRole: RoleResult = { ...SAMPLE_ROLE, postedLabel: undefined };
    const csv = buildTrackerCsv([undatedRole]);
    expect(csv).toContain("Date Undated");
    expect(csv).not.toContain("Recent (30d)");

    const md = buildMarkdownSummary([undatedRole], "Aarav");
    expect(md).toContain("# RoleScout AI — Verified Shortlist for Aarav");
    expect(md).toContain("Extracted Fact");
    expect(md).toContain("Date Undated");
    expect(md).toContain("https://careers.zohocorp.com/jobs/python-intern");
  });

  it("repairs trailing commas and control chars in parseJsonSafely", () => {
    const parsed = parseJsonSafely(
      '```json\n{"ok": true, "items": ["a", "b",],}\n```'
    ) as { ok: boolean; items: string[] };
    expect(parsed.ok).toBe(true);
    expect(parsed.items).toEqual(["a", "b"]);
  });
});
