import type { RoleResult, TrackedApplication } from "@/lib/schemas/agent";

const CSV_FORMULA_PREFIXES = ["=", "+", "-", "@"] as const;

function escapeCsvCell(rawValue: string | number | boolean): string {
  const str = String(rawValue);
  const firstChar = str[0];
  const neutralized =
    firstChar !== undefined &&
    CSV_FORMULA_PREFIXES.some((prefix) => prefix === firstChar)
      ? ` ${str}`
      : str;

  const escapedQuotes = neutralized.replace(/"/g, '""');
  return `"${escapedQuotes}"`;
}

export function buildTrackerCsv(results: RoleResult[]): string {
  const headers = [
    "Priority",
    "Company",
    "Role Title",
    "Location",
    "Fit Score",
    "Posted",
    "Verified Source",
    "Confidence",
    "Matched Skills",
    "Missing Skills",
    "GitHub Verified",
    "GitHub Org",
    "Source URL",
    "Critic Note",
    "Status",
  ];

  const rows: string[][] = [
    headers,
    ...results.map((role, index) => [
      `#${role.priorityRank ?? index + 1}`,
      role.company,
      role.roleTitle,
      role.location,
      String(role.fitScore),
      role.postedLabel ?? "Recent (30d)",
      role.sourceBadge ?? role.sourceDomain ?? "Verified Link",
      role.confidence,
      role.matchedSkills.join("; "),
      role.missingSkills.join("; "),
      role.githubVerified ? "Yes" : "No",
      role.githubOrg ?? "",
      role.sourceUrl,
      role.criticNote,
      "Ready to Apply",
    ]),
  ];

  const csvBody = rows
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
    .join("\r\n");

  return `\uFEFF${csvBody}\r\n`;
}

export function buildApplicationsTrackerCsv(
  applications: TrackedApplication[]
): string {
  const headers = [
    "Company",
    "Role Title",
    "Location",
    "Work Arrangement",
    "Fit Score",
    "Status",
    "Follow-Up Date",
    "Source",
    "Source URL",
    "Notes",
    "Updated At",
  ];

  const rows: string[][] = [
    headers,
    ...applications.map((app) => [
      app.company,
      app.roleTitle,
      app.location,
      app.workArrangement,
      String(app.fitScore),
      app.status,
      app.followUpDate ?? "",
      app.sourceBadge ?? "Verified Link",
      app.sourceUrl,
      app.notes,
      app.updatedAt.slice(0, 10),
    ]),
  ];

  const csvBody = rows
    .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
    .join("\r\n");

  return `\uFEFF${csvBody}\r\n`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatIcsUtcTimestamp(date: Date): string {
  const pad = (num: number): string => String(num).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

export function buildFollowUpIcs(
  results: RoleResult[],
  userName: string
): string {
  const now = new Date();
  const start = new Date(now.getTime());
  start.setDate(start.getDate() + 4);
  start.setHours(10, 0, 0, 0);

  const end = new Date(start.getTime() + 30 * 60 * 1000);

  const summary = `RoleScout Follow-Up: Check Internship Replies (${results.length} companies)`;
  const applicantLine =
    userName.trim().length > 0 ? `Applicant: ${userName.trim()}\n\n` : "";

  const companiesList = results
    .map(
      (role, index) =>
        `${index + 1}. ${role.company} — ${role.roleTitle} (Fit: ${role.fitScore}/100)\n   ${role.sourceUrl}`
    )
    .join("\n");

  const description = `${applicantLine}Shortlisted roles from RoleScout AI:\n${companiesList}`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RoleScout AI//Outreach Follow-Up//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:rolescout-followup-${now.getTime()}@rolescout.ai`,
    `DTSTAMP:${formatIcsUtcTimestamp(now)}`,
    `DTSTART:${formatIcsUtcTimestamp(start)}`,
    `DTEND:${formatIcsUtcTimestamp(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];

  return lines.join("\r\n");
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);

  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
}
