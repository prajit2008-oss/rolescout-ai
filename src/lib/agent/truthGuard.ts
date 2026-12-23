import { extractSkillsFromText } from "@/lib/skills/extractor";

export interface TruthAuditBulletInput {
  original: string;
  rewritten: string;
  rationale: string;
}

export interface TruthAuditBulletOutput {
  original: string;
  rewritten: string;
  rationale: string;
  matchedKeywords: string[];
  flaggedRemovedTerms: string[];
}

export interface TruthAuditResult {
  diffs: TruthAuditBulletOutput[];
  truthAuditPassed: boolean;
  sanitizedClaimsCount: number;
  truthAuditNote: string;
}

function extractNumbers(text: string): string[] {
  const matches = text.match(/\b\d+(?:\.\d+)?%?\b/g);
  return matches ? Array.from(new Set(matches)) : [];
}

/**
 * Deterministic Critic guardrail verifying that rewritten resume bullets
 * NEVER invent unverified numbers/metrics or claim skills absent from the
 * candidate's real resume text and saved profile skills.
 */
export function auditRewrittenResumeBullets(params: {
  sourceResumeText: string;
  userSkills: ReadonlyArray<string>;
  roleTargetKeywords: ReadonlyArray<string>;
  bullets: ReadonlyArray<TruthAuditBulletInput>;
}): TruthAuditResult {
  const sourceSkills = new Set([
    ...extractSkillsFromText(params.sourceResumeText).map((s) => s.toLowerCase()),
    ...params.userSkills.map((s) => s.trim().toLowerCase()).filter(Boolean),
  ]);
  const sourceNumbers = new Set(extractNumbers(params.sourceResumeText));
  const roleTargetSet = new Set(
    params.roleTargetKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean)
  );

  let sanitizedClaimsCount = 0;

  const diffs: TruthAuditBulletOutput[] = params.bullets.map((bullet) => {
    const flagged: string[] = [];

    // 1. Check for invented skills not present in source resume or profile
    const rewrittenSkills = extractSkillsFromText(bullet.rewritten);
    for (const skill of rewrittenSkills) {
      if (!sourceSkills.has(skill.toLowerCase())) {
        flagged.push(skill);
      }
    }

    // 2. Check for invented numeric metrics not present in source resume
    const rewrittenNumbers = extractNumbers(bullet.rewritten);
    const originalNumbers = new Set(extractNumbers(bullet.original));
    for (const num of rewrittenNumbers) {
      if (!sourceNumbers.has(num) && !originalNumbers.has(num)) {
        flagged.push(`metric:${num}`);
      }
    }

    const matchedKeywords = rewrittenSkills.filter(
      (s) =>
        sourceSkills.has(s.toLowerCase()) && roleTargetSet.has(s.toLowerCase())
    );

    if (flagged.length > 0) {
      sanitizedClaimsCount += flagged.length;
      return {
        original: bullet.original,
        rewritten: bullet.original,
        rationale:
          `Truth Guard blocked unverified term(s) (${flagged.join(", ")}) and preserved your original factual wording.`,
        matchedKeywords: extractSkillsFromText(bullet.original).filter((s) =>
          roleTargetSet.has(s.toLowerCase())
        ),
        flaggedRemovedTerms: flagged,
      };
    }

    return {
      original: bullet.original,
      rewritten: bullet.rewritten,
      rationale: bullet.rationale,
      matchedKeywords,
      flaggedRemovedTerms: [],
    };
  });

  const truthAuditPassed = sanitizedClaimsCount === 0;
  const truthAuditNote = truthAuditPassed
    ? "Truth Audit Passed: Zero fabricated skills or invented numeric metrics detected."
    : `Truth Audit Active: Blocked and reverted ${sanitizedClaimsCount} unverified skill/metric addition(s) to keep your resume 100% factual.`;

  return {
    diffs,
    truthAuditPassed,
    sanitizedClaimsCount,
    truthAuditNote,
  };
}
