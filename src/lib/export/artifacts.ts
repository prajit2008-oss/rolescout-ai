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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHref(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return "#";
  } catch {
    return "#";
  }
}

function openPrintableReport(title: string, bodyHtml: string): void {
  const popup = window.open("", "_blank", "noopener,noreferrer,width=960,height=720");
  if (!popup) {
    window.print();
    return;
  }

  const docHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #172033; margin: 32px; line-height: 1.45; }
    h1 { font-size: 20px; margin: 0 0 4px; color: #0B1530; }
    .meta { font-size: 12px; color: #64748B; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 12px; }
    th, td { border: 1px solid #CBD5E1; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #F1F5F9; font-weight: 600; color: #0B1530; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 999px; background: #E2E8F0; font-size: 11px; font-weight: 600; }
    a { color: #2563EB; text-decoration: none; word-break: break-all; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  ${bodyHtml}
  <script>window.addEventListener("load", function(){ setTimeout(function(){ window.focus(); window.print(); }, 150); });</script>
</body>
</html>`;

  popup.document.open();
  popup.document.write(docHtml);
  popup.document.close();
}

export function exportRolesPdfReport(
  results: RoleResult[],
  userName: string
): void {
  const generatedAt = new Date().toLocaleString();
  const applicant = userName.trim() ? `Candidate: ${escapeHtml(userName.trim())} • ` : "";
  const rowsHtml = results
    .map(
      (role, index) => `<tr>
        <td>#${role.priorityRank ?? index + 1}</td>
        <td><strong>${escapeHtml(role.company)}</strong><br/>${escapeHtml(role.roleTitle)}</td>
        <td>${escapeHtml(role.location)}</td>
        <td><span class="badge">${role.fitScore}/100</span></td>
        <td>${escapeHtml(role.postedLabel ?? "Recent (30d)")}<br/><small>${escapeHtml(role.sourceBadge ?? "Verified")}</small></td>
        <td>${escapeHtml(role.matchedSkills.join(", ") || "—")}</td>
        <td><a href="${escapeHtml(safeHref(role.sourceUrl))}">${escapeHtml(role.sourceUrl)}</a></td>
      </tr>`
    )
    .join("");

  const html = `
    <h1>RoleScout AI — Verified Shortlist Report</h1>
    <div class="meta">${applicant}Generated ${escapeHtml(generatedAt)} • ${results.length} Verified Openings</div>
    <table>
      <thead>
        <tr>
          <th>Priority</th>
          <th>Company &amp; Role</th>
          <th>Location</th>
          <th>Fit Score</th>
          <th>Posted / Source</th>
          <th>Matched Skills</th>
          <th>Verified URL</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  openPrintableReport("RoleScout AI — Verified Shortlist Report", html);
}

export function exportApplicationsPdfReport(
  applications: TrackedApplication[],
  userName: string
): void {
  const generatedAt = new Date().toLocaleString();
  const applicant = userName.trim() ? `Candidate: ${escapeHtml(userName.trim())} • ` : "";
  const rowsHtml = applications
    .map(
      (app) => `<tr>
        <td><strong>${escapeHtml(app.company)}</strong><br/>${escapeHtml(app.roleTitle)}</td>
        <td>${escapeHtml(app.location)}</td>
        <td><span class="badge">${escapeHtml(app.status.toUpperCase())}</span></td>
        <td>${app.fitScore}/100</td>
        <td>${escapeHtml(app.followUpDate ?? "—")}</td>
        <td>${escapeHtml(app.notes || "—")}</td>
        <td><a href="${escapeHtml(safeHref(app.sourceUrl))}">${escapeHtml(app.sourceUrl)}</a></td>
      </tr>`
    )
    .join("");

  const html = `
    <h1>RoleScout AI — Application Tracker Summary</h1>
    <div class="meta">${applicant}Generated ${escapeHtml(generatedAt)} • ${applications.length} Tracked Applications</div>
    <table>
      <thead>
        <tr>
          <th>Company &amp; Role</th>
          <th>Location</th>
          <th>Status</th>
          <th>Fit Score</th>
          <th>Follow-Up</th>
          <th>Notes</th>
          <th>Posting Link</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;

  openPrintableReport("RoleScout AI — Application Tracker Summary", html);
}
