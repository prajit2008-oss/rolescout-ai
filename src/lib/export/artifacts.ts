import type { RoleResult, TrackedApplication } from "@/lib/schemas/agent";

const CSV_FORMULA_PREFIXES = ["=", "+", "-", "@", "\t", "\r"] as const;

function normalizeCsvText(rawValue: string | number | boolean): string {
  return String(rawValue)
    .replace(/\r?\n+/g, " ")
    .replace(/\t+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function escapeCsvCell(rawValue: string | number | boolean): string {
  const str = normalizeCsvText(rawValue);
  const firstChar = str[0];
  const neutralized =
    firstChar !== undefined &&
    CSV_FORMULA_PREFIXES.some((prefix) => prefix === firstChar)
      ? `'${str}`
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
    "Work Mode",
    "Fit Score (0-100)",
    "Skills Match (/60)",
    "GitHub Match (/25)",
    "Location Match (/15)",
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
      role.workArrangement ?? "unspecified",
      String(role.fitScore),
      String(role.scoreBreakdown?.skillScore ?? ""),
      String(role.scoreBreakdown?.githubScore ?? ""),
      String(role.scoreBreakdown?.locationScore ?? ""),
      role.postedLabel ?? "Date Undated",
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

export function buildMarkdownSummary(
  results: RoleResult[],
  userName = ""
): string {
  const headerName = userName.trim() ? ` for ${userName.trim()}` : "";
  const generated = new Date().toISOString().slice(0, 10);
  const lines: string[] = [
    `# RoleScout AI — Verified Shortlist${headerName}`,
    "",
    `_Generated on ${generated} · ${results.length} verified ${results.length === 1 ? "role" : "roles"}_`,
    "",
    "---",
    "",
  ];

  results.forEach((role, index) => {
    const rank = role.priorityRank ?? index + 1;
    const ghStatus = role.githubVerified
      ? `Verified ([GitHub Org](${role.githubOrg ?? "#"})) — ${role.githubTopLanguages.slice(0, 4).join(", ") || "Public repos"}`
      : "Unverified (no exact public org match)";
    const breakdown = role.scoreBreakdown
      ? `Skills ${role.scoreBreakdown.skillScore}/60 · GitHub ${role.scoreBreakdown.githubScore}/25 · Location ${role.scoreBreakdown.locationScore}/15`
      : `Overall ${role.fitScore}/100`;

    lines.push(
      `## #${rank} ${role.company} — ${role.roleTitle}`,
      `- **Location:** ${role.location} (${role.workArrangement ?? "unspecified"})`,
      `- **Posted:** ${role.postedLabel ?? "Date Undated"}`,
      `- **Fit Score:** **${role.fitScore}/100** (${breakdown})`,
      `- **Confidence:** ${role.confidence.toUpperCase()}`,
      `- **Matched Skills (Extracted Fact):** ${role.matchedSkills.length > 0 ? role.matchedSkills.join(", ") : "None detected"}`,
      `- **Skill Gaps (Extracted Fact):** ${role.missingSkills.length > 0 ? role.missingSkills.join(", ") : "None detected"}`,
      `- **GitHub Verification (Extracted Fact):** ${ghStatus}`,
      `- **Source Link:** [Open verified posting](${role.sourceUrl})`,
      `- **Audit Note:** ${role.criticNote}`,
      ""
    );
  });

  lines.push(
    "---",
    "_Note: Automated legitimacy indicators and AI-generated outreach drafts support human review; always verify postings directly on the employer's official portal._"
  );

  return lines.join("\n");
}

export function buildApplicationsTrackerCsv(
  applications: TrackedApplication[]
): string {
  const headers = [
    "Company",
    "Role Title",
    "Location",
    "Work Arrangement",
    "Fit Score (0-100)",
    "Status",
    "Follow-Up Date",
    "Matched Skills",
    "Missing Skills",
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
      app.status.toUpperCase(),
      app.followUpDate ?? "",
      app.matchedSkills.join("; "),
      app.missingSkills.join("; "),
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

function formatHostLabel(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "Verified Link";
  }
}

function getScoreBadgeColors(score: number): {
  bg: string;
  text: string;
  bar: string;
} {
  if (score >= 70) {
    return { bg: "#ECFDF5", text: "#047857", bar: "#059669" };
  }
  if (score >= 45) {
    return { bg: "#EEF2FF", text: "#4338CA", bar: "#4F46E5" };
  }
  return { bg: "#FFFBEB", text: "#B45309", bar: "#D97706" };
}

function getStatusColors(status: string): { bg: string; text: string; border: string } {
  switch (status.toLowerCase()) {
    case "offer":
      return { bg: "#ECFDF5", text: "#047857", border: "#A7F3D0" };
    case "interview":
      return { bg: "#F0FDFA", text: "#0F766E", border: "#99F6E4" };
    case "assessment":
      return { bg: "#FFFBEB", text: "#B45309", border: "#FDE68A" };
    case "applied":
      return { bg: "#EEF2FF", text: "#4338CA", border: "#C7D2FE" };
    case "interested":
      return { bg: "#EFF6FF", text: "#1D4ED8", border: "#BFDBFE" };
    case "rejected":
      return { bg: "#FFF1F2", text: "#BE123C", border: "#FECDD3" };
    default:
      return { bg: "#F1F5F9", text: "#334155", border: "#CBD5E1" };
  }
}

export function buildRolesPdfDocumentHtml(
  results: RoleResult[],
  userName: string,
  generatedAtLabel?: string
): string {
  const generatedAt = generatedAtLabel ?? new Date().toLocaleString();
  const applicant = userName.trim()
    ? `Candidate: ${escapeHtml(userName.trim())} &bull; `
    : "";
  const avgFit =
    results.length > 0
      ? Math.round(
          results.reduce((acc, r) => acc + r.fitScore, 0) / results.length
        )
      : 0;
  const githubVerifiedCount = results.filter((r) => r.githubVerified).length;

  const rowsHtml = results
    .map((role, index) => {
      const scoreStyle = getScoreBadgeColors(role.fitScore);
      const href = safeHref(role.sourceUrl);
      const host = formatHostLabel(role.sourceUrl);
      const skillsList =
        role.matchedSkills.length > 0
          ? role.matchedSkills.slice(0, 6).join(", ")
          : "No direct overlap listed";

      return `<tr>
        <td class="col-center"><strong>#${role.priorityRank ?? index + 1}</strong></td>
        <td>
          <div class="cell-title">${escapeHtml(role.company)}</div>
          <div class="cell-sub">${escapeHtml(role.roleTitle)}</div>
        </td>
        <td>
          <div>${escapeHtml(role.location)}</div>
          ${role.workArrangement && role.workArrangement !== "unspecified" ? `<div class="muted">${escapeHtml(role.workArrangement)}</div>` : ""}
        </td>
        <td class="col-center">
          <span class="score-pill" style="background:${scoreStyle.bg};color:${scoreStyle.text};">${role.fitScore}/100</span>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.max(0, Math.min(100, role.fitScore))}%;background:${scoreStyle.bar};"></div></div>
        </td>
        <td>
          <div>${escapeHtml(role.postedLabel ?? "Recent (30d)")}</div>
          <div class="muted">${escapeHtml(role.sourceBadge ?? "Verified")}${role.githubVerified ? " &bull; GitHub OK" : ""}</div>
        </td>
        <td>${escapeHtml(skillsList)}</td>
        <td>
          <a href="${escapeHtml(href)}">View Posting &nearr;</a>
          <div class="muted domain">${escapeHtml(host)}</div>
        </td>
      </tr>`;
    })
    .join("");

  const bodyHtml = `
    <div class="report-header">
      <div>
        <div class="brand-kicker">ROLESCOUT AI &bull; VERIFIED CAREER SHORTLIST</div>
        <h1>Verified Internship &amp; Role Shortlist</h1>
        <div class="meta">${applicant}Generated ${escapeHtml(generatedAt)}</div>
      </div>
      <div class="kpi-grid">
        <div class="kpi"><span class="kpi-label">Verified Roles</span><span class="kpi-val">${results.length}</span></div>
        <div class="kpi"><span class="kpi-label">Average Fit</span><span class="kpi-val">${avgFit}/100</span></div>
        <div class="kpi"><span class="kpi-label">GitHub Confirmed</span><span class="kpi-val">${githubVerifiedCount}</span></div>
      </div>
    </div>
    <table>
      <colgroup>
        <col style="width: 6%;" />
        <col style="width: 23%;" />
        <col style="width: 13%;" />
        <col style="width: 10%;" />
        <col style="width: 15%;" />
        <col style="width: 19%;" />
        <col style="width: 14%;" />
      </colgroup>
      <thead>
        <tr>
          <th class="col-center">Rank</th>
          <th>Company &amp; Role</th>
          <th>Location</th>
          <th class="col-center">Fit Score</th>
          <th>Posted &amp; Source</th>
          <th>Matched Skills</th>
          <th>Application Link</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="report-footer">RoleScout AI &bull; Deterministic 60/25/15 Fit Scoring &bull; Verified Live Listings</div>
  `;

  return wrapPrintableDocument(
    "RoleScout AI — Verified Shortlist Report",
    bodyHtml
  );
}

export function buildApplicationsPdfDocumentHtml(
  applications: TrackedApplication[],
  userName: string,
  generatedAtLabel?: string
): string {
  const generatedAt = generatedAtLabel ?? new Date().toLocaleString();
  const applicant = userName.trim()
    ? `Candidate: ${escapeHtml(userName.trim())} &bull; `
    : "";
  const activeCount = applications.filter((a) =>
    ["applied", "assessment", "interview", "offer"].includes(a.status)
  ).length;
  const followUpCount = applications.filter((a) =>
    Boolean(a.followUpDate)
  ).length;

  const rowsHtml = applications
    .map((app) => {
      const statusColors = getStatusColors(app.status);
      const scoreStyle = getScoreBadgeColors(app.fitScore);
      const href = safeHref(app.sourceUrl);
      const host = formatHostLabel(app.sourceUrl);

      return `<tr>
        <td>
          <div class="cell-title">${escapeHtml(app.company)}</div>
          <div class="cell-sub">${escapeHtml(app.roleTitle)}</div>
        </td>
        <td>
          <div>${escapeHtml(app.location)}</div>
          ${app.workArrangement !== "unspecified" ? `<div class="muted">${escapeHtml(app.workArrangement)}</div>` : ""}
        </td>
        <td class="col-center">
          <span class="status-pill" style="background:${statusColors.bg};color:${statusColors.text};border-color:${statusColors.border};">${escapeHtml(app.status.toUpperCase())}</span>
        </td>
        <td class="col-center">
          <span class="score-pill" style="background:${scoreStyle.bg};color:${scoreStyle.text};">${app.fitScore}/100</span>
        </td>
        <td class="col-center mono">${escapeHtml(app.followUpDate ?? "—")}</td>
        <td>${escapeHtml(app.notes || "—")}</td>
        <td>
          <a href="${escapeHtml(href)}">View Posting &nearr;</a>
          <div class="muted domain">${escapeHtml(host)}</div>
        </td>
      </tr>`;
    })
    .join("");

  const bodyHtml = `
    <div class="report-header">
      <div>
        <div class="brand-kicker">ROLESCOUT AI &bull; PIPELINE SUMMARY</div>
        <h1>Application Tracker Report</h1>
        <div class="meta">${applicant}Generated ${escapeHtml(generatedAt)}</div>
      </div>
      <div class="kpi-grid">
        <div class="kpi"><span class="kpi-label">Tracked</span><span class="kpi-val">${applications.length}</span></div>
        <div class="kpi"><span class="kpi-label">Active Pipeline</span><span class="kpi-val">${activeCount}</span></div>
        <div class="kpi"><span class="kpi-label">Follow-Ups</span><span class="kpi-val">${followUpCount}</span></div>
      </div>
    </div>
    <table>
      <colgroup>
        <col style="width: 21%;" />
        <col style="width: 13%;" />
        <col style="width: 11%;" />
        <col style="width: 9%;" />
        <col style="width: 11%;" />
        <col style="width: 21%;" />
        <col style="width: 14%;" />
      </colgroup>
      <thead>
        <tr>
          <th>Company &amp; Role</th>
          <th>Location</th>
          <th class="col-center">Status</th>
          <th class="col-center">Fit Score</th>
          <th class="col-center">Follow-Up</th>
          <th>Notes</th>
          <th>Posting Link</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="report-footer">RoleScout AI &bull; Application Pipeline &amp; Follow-Up Export</div>
  `;

  return wrapPrintableDocument(
    "RoleScout AI — Application Tracker Summary",
    bodyHtml
  );
}

function wrapPrintableDocument(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm 14mm; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body { padding: 20px 24px; }
    .report-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      padding-bottom: 14px;
      margin-bottom: 14px;
      border-bottom: 2px solid #0F172A;
    }
    .brand-kicker {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: #4F46E5;
      margin-bottom: 4px;
    }
    h1 { font-size: 19px; font-weight: 700; margin: 0 0 4px; color: #0F172A; }
    .meta { font-size: 11px; color: #64748B; }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(92px, 1fr));
      gap: 8px;
      flex-shrink: 0;
    }
    .kpi {
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 8px;
      padding: 6px 10px;
      text-align: center;
    }
    .kpi-label { display: block; font-size: 10px; color: #64748B; font-weight: 600; }
    .kpi-val { display: block; font-size: 14px; color: #0F172A; font-weight: 700; margin-top: 2px; }
    table {
      width: 100%;
      table-layout: fixed;
      border-collapse: collapse;
      font-size: 11px;
    }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; break-inside: avoid; }
    th, td {
      border: 1px solid #E2E8F0;
      padding: 8px 9px;
      text-align: left;
      vertical-align: top;
      overflow-wrap: anywhere;
      word-break: normal;
    }
    th {
      background: #0F172A;
      color: #FFFFFF;
      font-weight: 600;
      font-size: 10.5px;
      letter-spacing: 0.02em;
    }
    tbody tr:nth-child(even) { background: #F8FAFC; }
    .col-center { text-align: center; }
    .cell-title { font-weight: 700; color: #0F172A; margin-bottom: 2px; }
    .cell-sub { color: #334155; font-weight: 500; }
    .muted { font-size: 10px; color: #64748B; margin-top: 2px; }
    .domain { overflow-wrap: anywhere; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 10.5px; }
    .score-pill, .status-pill {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
    }
    .status-pill { border: 1px solid transparent; }
    .bar-track {
      width: 100%;
      height: 5px;
      background: #E2E8F0;
      border-radius: 999px;
      overflow: hidden;
      margin-top: 5px;
    }
    .bar-fill { height: 100%; border-radius: 999px; }
    a { color: #4338CA; font-weight: 600; text-decoration: none; white-space: nowrap; }
    .report-footer {
      margin-top: 12px;
      font-size: 10px;
      color: #64748B;
      text-align: right;
    }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  ${bodyHtml}
  <script>window.addEventListener("load", function(){ setTimeout(function(){ window.focus(); window.print(); }, 180); });</script>
</body>
</html>`;
}

function openPrintableHtml(docHtml: string): void {
  const popup = window.open("", "_blank", "noopener,noreferrer,width=1080,height=760");
  if (!popup) {
    window.print();
    return;
  }

  popup.document.open();
  popup.document.write(docHtml);
  popup.document.close();
}

export function exportRolesPdfReport(
  results: RoleResult[],
  userName: string
): void {
  openPrintableHtml(buildRolesPdfDocumentHtml(results, userName));
}

export function exportApplicationsPdfReport(
  applications: TrackedApplication[],
  userName: string
): void {
  openPrintableHtml(buildApplicationsPdfDocumentHtml(applications, userName));
}
