import type { RoleWorkArrangement, WorkArrangement } from "@/lib/schemas/agent";
import {
  CANONICAL_SKILLS,
  extractSkillsFromText,
  normalizeSkillName,
} from "@/lib/skills/extractor";

export { CANONICAL_SKILLS, extractSkillsFromText, normalizeSkillName };

const INDIAN_TECH_CITIES = new Set([
  "bengaluru",
  "bangalore",
  "chennai",
  "hyderabad",
  "pune",
  "mumbai",
  "delhi",
  "ncr",
  "noida",
  "gurugram",
  "gurgaon",
  "kolkata",
  "ahmedabad",
  "india",
]);

const CITY_SYNONYMS: ReadonlyMap<string, string> = new Map([
  ["bangalore", "bengaluru"],
  ["gurgaon", "gurugram"],
]);

function normalizeLocationTokens(location: string): string[] {
  return location
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .map((token) => CITY_SYNONYMS.get(token) ?? token);
}

function computeLocationAndWorkScore(params: {
  roleLocation: string;
  preferredLocation: string;
  roleArrangement?: RoleWorkArrangement;
  preferredArrangement?: WorkArrangement;
}): number {
  const roleNorm = params.roleLocation.trim().toLowerCase();
  const prefNorm = params.preferredLocation.trim().toLowerCase();
  const prefArr = params.preferredArrangement ?? "any";
  const roleArr =
    params.roleArrangement && params.roleArrangement !== "unspecified"
      ? params.roleArrangement
      : roleNorm.includes("remote")
        ? "remote"
        : roleNorm.includes("hybrid")
          ? "hybrid"
          : "unspecified";

  if (prefArr === "remote") {
    if (roleArr === "remote" || roleNorm.includes("remote")) {
      return 15;
    }
    if (roleArr === "hybrid" || roleNorm.includes("hybrid")) {
      return 9;
    }
    return 4;
  }

  if (prefArr === "hybrid" && (roleArr === "hybrid" || roleNorm.includes("hybrid"))) {
    return 15;
  }

  if (prefArr === "onsite") {
    const roleTokensOnsite = normalizeLocationTokens(params.roleLocation);
    const prefTokensOnsite = normalizeLocationTokens(params.preferredLocation);
    const roleSetOnsite = new Set(roleTokensOnsite);
    const cityMatch =
      prefTokensOnsite.length > 0 &&
      prefTokensOnsite.some((t) => roleSetOnsite.has(t));

    if (roleArr === "onsite" && cityMatch) {
      return 15;
    }
    if (roleArr === "hybrid" && cityMatch) {
      return 9;
    }
    if (roleArr === "remote" && !cityMatch) {
      return 4;
    }
    if (cityMatch && roleArr !== "remote") {
      return 15;
    }
    return 4;
  }

  if (
    roleNorm.includes("remote") &&
    (prefNorm === "" || prefNorm.includes("remote"))
  ) {
    return 15;
  }

  const roleTokens = normalizeLocationTokens(params.roleLocation);
  const prefTokens = normalizeLocationTokens(params.preferredLocation);

  if (roleTokens.length === 0 || prefTokens.length === 0) {
    return roleNorm.includes("remote") ? 15 : 8;
  }

  const roleSet = new Set(roleTokens);
  const hasDirectTokenOverlap = prefTokens.some((token) => roleSet.has(token));

  if (hasDirectTokenOverlap || roleNorm.includes("remote")) {
    return 15;
  }

  const roleInIndia = roleTokens.some((token) => INDIAN_TECH_CITIES.has(token));
  const prefInIndia = prefTokens.some((token) => INDIAN_TECH_CITIES.has(token));

  if (
    (roleInIndia && prefInIndia) ||
    roleNorm.includes("hybrid") ||
    roleNorm.includes("anywhere")
  ) {
    return 8;
  }

  return 4;
}

export interface ScoreRoleFitInput {
  userSkills: string[];
  roleText: string;
  roleLocation: string;
  preferredLocation: string;
  roleArrangement?: RoleWorkArrangement;
  preferredArrangement?: WorkArrangement;
  githubTopLanguages: string[];
  githubVerified: boolean;
}

export interface ScoreRoleFitResult {
  fitScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  breakdown: {
    skillScore: number;
    githubScore: number;
    locationScore: number;
  };
}

/**
 * Deterministic 100-point compatibility scorer without double-counting:
 * - Required Skill Overlap (60 pts): Strictly against skills mentioned in `roleText`.
 * - Verified Tech Stack Compatibility (25 pts): Strictly against confirmed GitHub languages.
 * - Location & Work Arrangement Fit (15 pts): City/region + Remote/Hybrid preference alignment.
 */
export function scoreRoleFit(input: ScoreRoleFitInput): ScoreRoleFitResult {
  const userSkillMap = new Map<string, string>();
  for (const rawSkill of input.userSkills) {
    const normalized = normalizeSkillName(rawSkill);
    if (normalized) {
      userSkillMap.set(normalized.toLowerCase(), normalized);
    }
  }

  // Extract skills strictly from the job listing text so GitHub languages are not double-counted
  const extractedRoleSkills = extractSkillsFromText(input.roleText);
  const roleSkills: string[] = [];
  const roleSeen = new Set<string>();
  for (const skill of extractedRoleSkills) {
    const key = skill.toLowerCase();
    if (!roleSeen.has(key)) {
      roleSeen.add(key);
      roleSkills.push(skill);
    }
  }

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const roleSkill of roleSkills) {
    if (userSkillMap.has(roleSkill.toLowerCase())) {
      matchedSkills.push(roleSkill);
    } else {
      missingSkills.push(roleSkill);
    }
  }

  let skillScore: number;
  if (roleSkills.length === 0) {
    skillScore = 35;
  } else if (userSkillMap.size === 0) {
    skillScore = 25;
  } else {
    skillScore = Math.round((matchedSkills.length / roleSkills.length) * 60);
  }

  const normalizedGithubLangs: string[] = [];
  const githubSeen = new Set<string>();
  for (const lang of input.githubTopLanguages) {
    const normalized = normalizeSkillName(lang);
    if (normalized && !githubSeen.has(normalized.toLowerCase())) {
      githubSeen.add(normalized.toLowerCase());
      normalizedGithubLangs.push(normalized);
    }
  }

  let githubScore: number;
  if (input.githubVerified) {
    const githubMatches = normalizedGithubLangs.filter((lang) =>
      userSkillMap.has(lang.toLowerCase())
    ).length;

    const overlapPoints =
      normalizedGithubLangs.length > 0 && userSkillMap.size > 0
        ? Math.round((githubMatches / normalizedGithubLangs.length) * 15)
        : 0;

    githubScore = 10 + overlapPoints;
  } else {
    githubScore = 5;
  }

  const locationScore = computeLocationAndWorkScore({
    roleLocation: input.roleLocation,
    preferredLocation: input.preferredLocation,
    roleArrangement: input.roleArrangement,
    preferredArrangement: input.preferredArrangement,
  });

  const fitScore = Math.min(
    100,
    Math.max(0, Math.round(skillScore + githubScore + locationScore))
  );

  return {
    fitScore,
    matchedSkills,
    missingSkills: missingSkills.slice(0, 6),
    breakdown: {
      skillScore,
      githubScore,
      locationScore,
    },
  };
}
