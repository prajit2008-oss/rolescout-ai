import type { LegitimacyAssessment } from "@/lib/schemas/agent";

export interface AssessLegitimacyInput {
  company: string;
  roleTitle: string;
  summary: string;
  sourceUrl: string;
  isTrustedSource: boolean;
  recencyScore?: number;
  postedLabel?: string;
  experienceRequired?: string;
  githubVerified: boolean;
  githubActivitySummary?: string;
}

const SCAM_FEE_PATTERNS: ReadonlyArray<{ regex: RegExp; reason: string }> = [
  {
    regex:
      /\b(registration\s+fee|certificate\s+fee|training\s+fee|security\s+deposit|refundable\s+deposit|pay\s+to\s+apply|placement\s+fee|processing\s+fee|buy\s+(?:a|our)\s+course)\b/i,
    reason: "Mentions upfront fee, deposit, or pay-to-join language",
  },
  {
    regex: /\b(whatsapp\s+only|dm\s+on\s+telegram|join\s+telegram\s+channel)\b/i,
    reason: "Routes applicants through informal messaging channels",
  },
  {
    regex: /\b(earn\s+unlimited|guaranteed\s+placement|100%\s+job\s+guarantee|no\s+interview\s+required)\b/i,
    reason: "Uses unrealistic hiring promises common in spam listings",
  },
];

const UNPAID_PATTERN = /\bunpaid\b|\bno\s+stipend\b/i;
const INTERN_TITLE_PATTERN = /\b(intern|internship|trainee)\b/i;
const SENIOR_EXP_MISMATCH_PATTERN = /\b([3-9]|1\d)\s*\+?\s*(?:years?|yrs?)\b/i;

export function assessRoleLegitimacy(
  input: AssessLegitimacyInput
): LegitimacyAssessment {
  let score = 70;
  const signals: string[] = [];
  let hasHighRiskFlag = false;

  const combinedText = `${input.roleTitle} ${input.summary} ${input.experienceRequired ?? ""}`;

  // 1. Source trust
  if (input.isTrustedSource) {
    score += 12;
    signals.push("Listed on a recognized career portal or ATS domain");
  } else {
    score -= 10;
    signals.push("Independent / lesser-known listing domain — verify URL before applying");
  }

  // 2. Scam / predatory fee detection
  for (const pattern of SCAM_FEE_PATTERNS) {
    if (pattern.regex.test(combinedText)) {
      score -= 40;
      hasHighRiskFlag = true;
      signals.push(`Red flag: ${pattern.reason}`);
    }
  }

  // 3. Experience mismatch on intern posts
  if (
    INTERN_TITLE_PATTERN.test(input.roleTitle) &&
    SENIOR_EXP_MISMATCH_PATTERN.test(input.experienceRequired ?? input.summary)
  ) {
    score -= 15;
    signals.push("Internship title paired with multi-year experience requirement");
  }

  // 4. Unpaid flag (caution, not automatic scam)
  if (UNPAID_PATTERN.test(combinedText)) {
    score -= 8;
    signals.push("Listing mentions unpaid / no-stipend terms — confirm learning value");
  }

  // 5. Posting freshness (ghost-job risk)
  const recency = input.recencyScore ?? 50;
  if (recency >= 75) {
    score += 10;
    signals.push(
      `Fresh posting (${input.postedLabel ?? "recently indexed"})`
    );
  } else if (recency >= 45) {
    score += 2;
    signals.push(
      `Moderate recency (${input.postedLabel ?? "check closing date"})`
    );
  } else {
    score -= 18;
    signals.push(
      `Ghost-job caution: older or undated listing (${input.postedLabel ?? "verify if still open"})`
    );
  }

  // 6. Employer engineering footprint
  if (input.githubVerified) {
    const summaryLower = (input.githubActivitySummary ?? "").toLowerCase();
    if (summaryLower.includes("active this month") || summaryLower.includes("updated recently")) {
      score += 10;
      signals.push(`Active public GitHub org (${input.githubActivitySummary})`);
    } else if (summaryLower.includes("last push")) {
      const yearMatch = summaryLower.match(/last push (\d{4})/);
      const year = yearMatch?.[1] ? Number(yearMatch[1]) : 9999;
      if (year <= new Date().getUTCFullYear() - 2) {
        score -= 5;
        signals.push(`Verified GitHub org, but public repos look quiet (${input.githubActivitySummary})`);
      } else {
        score += 5;
        signals.push(`Verified public GitHub org (${input.githubActivitySummary})`);
      }
    } else {
      score += 6;
      signals.push("Verified public GitHub engineering organization");
    }
  }

  const clamped = Math.max(5, Math.min(100, Math.round(score)));
  const riskLevel: LegitimacyAssessment["riskLevel"] =
    hasHighRiskFlag || clamped < 45
      ? "high"
      : clamped < 72
        ? "caution"
        : "low";

  const label =
    riskLevel === "high"
      ? hasHighRiskFlag
        ? "Scam / Red-Flag Risk"
        : "Likely Stale / High Caution"
      : riskLevel === "caution"
        ? "Verify Freshness"
        : "Verified Active Signal";

  return {
    riskLevel,
    label,
    score: clamped,
    signals: signals.slice(0, 6),
  };
}
