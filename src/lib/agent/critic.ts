import type { LanguageCode, OutreachDraft, RoleResult } from "@/lib/schemas/agent";

export interface CriticAuditInput {
  rawTavilyUrls: string[];
  candidates: RoleResult[];
  drafts: OutreachDraft[];
  requestedLanguage: LanguageCode;
  userName: string;
}

export interface CriticAuditOutput {
  verifiedResults: RoleResult[];
  verifiedDrafts: OutreachDraft[];
  criticSummary: string;
  removedCount: number;
  sanitizedDraftCount: number;
}

export function normalizeUrlForMatch(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed.length === 0) {
    return "";
  }

  try {
    const parsed = new URL(trimmed);
    const hostname = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const pathname = parsed.pathname.replace(/\/+$/, "");
    return `${hostname}${pathname}`;
  } catch {
    return "";
  }
}

function slugifyCompany(company: string): string {
  const slug = company
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  return slug.length > 0 ? slug : "company";
}

function buildAuditedConfidenceAndNote(role: RoleResult, fitScore: number): {
  confidence: RoleResult["confidence"];
  criticNote: string;
} {
  if (role.githubVerified && fitScore >= 60) {
    const langs =
      role.githubTopLanguages.slice(0, 3).join(", ") || "public repos";
    return {
      confidence: "high",
      criticNote: `Verified live listing + active GitHub org (${langs}).`,
    };
  }

  if (fitScore >= 40) {
    return {
      confidence: "medium",
      criticNote: role.githubVerified
        ? "Verified live listing + GitHub org; moderate skill overlap."
        : "Verified live listing; no public GitHub org found to cross-check.",
    };
  }

  return {
    confidence: "low",
    criticNote:
      "Verified live listing, but low skill overlap or missing public GitHub verification.",
  };
}

const NAME_PLACEHOLDER_REGEX = /\[(?:your\s+name|name)\]/gi;
const BRACKET_PLACEHOLDER_REGEX =
  /\[(?:insert[^\]]*|company|role|date|phone|email|link)\]/gi;
const ANGLE_TAG_PLACEHOLDER_REGEX = /<[^>]+>/g;
const TODO_PLACEHOLDER_REGEX = /\bTODO\b/g;

function sanitizeDraftText(
  text: string,
  safeUserName: string
): { cleaned: string; changed: boolean } {
  let current = text;

  current = current.replace(NAME_PLACEHOLDER_REGEX, safeUserName);
  current = current.replace(BRACKET_PLACEHOLDER_REGEX, "");
  current = current.replace(ANGLE_TAG_PLACEHOLDER_REGEX, "");
  current = current.replace(TODO_PLACEHOLDER_REGEX, "");

  current = current
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    cleaned: current,
    changed: current !== text.trim(),
  };
}

function buildFallbackSubjectAndBody(
  role: RoleResult,
  language: LanguageCode,
  safeUserName: string
): { subject: string; body: string } {
  const matched =
    role.matchedSkills.length > 0
      ? role.matchedSkills.slice(0, 3).join(", ")
      : "software engineering";

  if (language === "ta") {
    return {
      subject: `${role.company} - ${role.roleTitle} விண்ணப்பம்`,
      body: `வணக்கம் ${role.company} குழுவினரே,\n\n${role.roleTitle} பொறுப்புக்கு நான் (${safeUserName}) விண்ணப்பிக்க விரும்புகிறேன். ${matched} திறன்களில் எனது அனுபவம் உங்கள் குழுவுக்கு பயனுள்ளதாக இருக்கும்.\n\nநன்றி,\n${safeUserName}`,
    };
  }

  if (language === "hi") {
    return {
      subject: `${role.company} - ${role.roleTitle} के लिए आवेदन`,
      body: `नमस्ते ${role.company} टीम,\n\nमैं (${safeUserName}) ${role.roleTitle} भूमिका के लिए आवेदन करना चाहता हूँ। ${matched} में मेरा अनुभव आपकी टीम के लिए उपयोगी हो सकता है।\n\nधन्यवाद,\n${safeUserName}`,
    };
  }

  return {
    subject: `Application for ${role.roleTitle} at ${role.company}`,
    body: `Hi ${role.company} Team,\n\nI am writing to express my interest in the ${role.roleTitle} opportunity. My experience with ${matched} aligns well with your team's work.\n\nBest regards,\n${safeUserName}`,
  };
}

export function auditAgentOutputs(input: CriticAuditInput): CriticAuditOutput {
  const safeUserName = input.userName.trim() || "Applicant";

  // 1. Zero-Hallucination URL Audit
  const normalizedSourceUrls = new Set<string>();
  for (const rawUrl of input.rawTavilyUrls) {
    const normalized = normalizeUrlForMatch(rawUrl);
    if (normalized.length > 0) {
      normalizedSourceUrls.add(normalized);
    }
  }

  const urlGroundedCandidates = input.candidates.filter((candidate) => {
    const normalizedCandidateUrl = normalizeUrlForMatch(candidate.sourceUrl);
    return (
      normalizedCandidateUrl.length > 0 &&
      normalizedSourceUrls.has(normalizedCandidateUrl)
    );
  });

  const removedCount = input.candidates.length - urlGroundedCandidates.length;

  // 2. Score & Confidence Audit
  const verifiedResults: RoleResult[] = urlGroundedCandidates.map((role) => {
    const clampedScore = Math.min(100, Math.max(0, Math.round(role.fitScore)));
    const { confidence, criticNote } = buildAuditedConfidenceAndNote(
      role,
      clampedScore
    );

    return {
      ...role,
      fitScore: clampedScore,
      confidence,
      criticNote,
    };
  });

  // 3. Outreach Draft Audit & Sanitization
  const verifiedRolesByComposite = new Map<string, RoleResult>();
  const verifiedRolesByCompany = new Map<string, RoleResult>();
  for (const role of verifiedResults) {
    const companyKey = role.company.trim().toLowerCase();
    const compositeKey = `${companyKey}::${role.roleTitle.trim().toLowerCase()}`;
    if (!verifiedRolesByComposite.has(compositeKey)) {
      verifiedRolesByComposite.set(compositeKey, role);
    }
    if (!verifiedRolesByCompany.has(companyKey)) {
      verifiedRolesByCompany.set(companyKey, role);
    }
  }

  let sanitizedDraftCount = 0;
  const verifiedDrafts: OutreachDraft[] = [];

  for (const draft of input.drafts) {
    const companyKey = draft.company.trim().toLowerCase();
    const compositeKey = `${companyKey}::${draft.roleTitle.trim().toLowerCase()}`;
    const matchingRole =
      verifiedRolesByComposite.get(compositeKey) ??
      verifiedRolesByCompany.get(companyKey);
    if (!matchingRole) {
      continue;
    }

    let draftWasModified = false;

    const normalizedEmail = draft.recipientEmail.trim().toLowerCase();
    const safeEmail = normalizedEmail.endsWith(".example.com")
      ? draft.recipientEmail.trim()
      : `careers+test@${slugifyCompany(draft.company)}.example.com`;
    if (safeEmail !== draft.recipientEmail) {
      draftWasModified = true;
    }

    const subjectAudit = sanitizeDraftText(draft.subject, safeUserName);
    const bodyAudit = sanitizeDraftText(draft.body, safeUserName);
    if (subjectAudit.changed || bodyAudit.changed) {
      draftWasModified = true;
    }

    const fallback = buildFallbackSubjectAndBody(
      matchingRole,
      input.requestedLanguage,
      safeUserName
    );

    const finalSubject =
      subjectAudit.cleaned.length > 0 ? subjectAudit.cleaned : fallback.subject;
    const finalBody =
      bodyAudit.cleaned.length > 0 ? bodyAudit.cleaned : fallback.body;

    if (subjectAudit.cleaned.length === 0 || bodyAudit.cleaned.length === 0) {
      draftWasModified = true;
    }

    if (draft.language !== input.requestedLanguage) {
      draftWasModified = true;
    }

    if (draftWasModified) {
      sanitizedDraftCount += 1;
    }

    verifiedDrafts.push({
      ...draft,
      recipientEmail: safeEmail,
      subject: finalSubject,
      body: finalBody,
      language: input.requestedLanguage,
    });
  }

  // 4. Build Critic Summary
  const githubVerifiedCount = verifiedResults.filter(
    (role) => role.githubVerified
  ).length;

  const criticSummary = `Audited ${verifiedResults.length} verified roles (${githubVerifiedCount} GitHub-confirmed, ${removedCount} ungrounded entries removed) and ${verifiedDrafts.length} sandbox-safe drafts.`;

  return {
    verifiedResults,
    verifiedDrafts,
    criticSummary,
    removedCount,
    sanitizedDraftCount,
  };
}
