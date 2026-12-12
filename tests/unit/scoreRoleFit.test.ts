import { describe, expect, it } from "vitest";
import { scoreRoleFit } from "@/lib/tools/scoreRoleFit";

describe("scoreRoleFit deterministic scoring engine", () => {
  it("computes full 100-point score on complete skill, GitHub, and location match", () => {
    const result = scoreRoleFit({
      userSkills: ["Python", "FastAPI", "PostgreSQL", "Docker"],
      roleText: "Backend Intern using Python, FastAPI, PostgreSQL and Docker",
      roleLocation: "Bengaluru, India",
      preferredLocation: "Bengaluru",
      roleArrangement: "onsite",
      preferredArrangement: "any",
      githubTopLanguages: ["Python", "Docker"],
      githubVerified: true,
    });

    expect(result.fitScore).toBe(100);
    expect(result.breakdown).toEqual({
      skillScore: 60,
      githubScore: 25,
      locationScore: 15,
    });
    expect(result.missingSkills).toEqual([]);
  });

  it("does NOT double-count GitHub languages inside required skill overlap", () => {
    const withGithubOnly = scoreRoleFit({
      userSkills: ["Go", "Rust"],
      roleText: "Python Intern building Django APIs",
      roleLocation: "Bengaluru",
      preferredLocation: "Bengaluru",
      githubTopLanguages: ["Go"],
      githubVerified: true,
    });

    expect(withGithubOnly.matchedSkills).toEqual([]);
    expect(withGithubOnly.breakdown.skillScore).toBe(0);
    expect(withGithubOnly.breakdown.githubScore).toBe(25);
  });

  it("handles missing GitHub info and empty skill extraction fairly", () => {
    const result = scoreRoleFit({
      userSkills: ["JavaScript", "React"],
      roleText: "Software Engineering Intern",
      roleLocation: "Not Specified",
      preferredLocation: "Chennai",
      githubTopLanguages: [],
      githubVerified: false,
    });

    expect(result.breakdown.skillScore).toBe(35);
    expect(result.breakdown.githubScore).toBe(5);
    expect(result.fitScore).toBeGreaterThanOrEqual(40);
    expect(result.fitScore).toBeLessThanOrEqual(100);
  });

  it("scores remote preference alignment accurately", () => {
    const remoteMatch = scoreRoleFit({
      userSkills: ["React"],
      roleText: "Frontend React Intern",
      roleLocation: "Remote India",
      preferredLocation: "Chennai",
      roleArrangement: "remote",
      preferredArrangement: "remote",
      githubTopLanguages: [],
      githubVerified: false,
    });

    const remoteMismatch = scoreRoleFit({
      userSkills: ["React"],
      roleText: "Frontend React Intern",
      roleLocation: "Chennai Onsite",
      preferredLocation: "Chennai",
      roleArrangement: "onsite",
      preferredArrangement: "remote",
      githubTopLanguages: [],
      githubVerified: false,
    });

    expect(remoteMatch.breakdown.locationScore).toBe(15);
    expect(remoteMismatch.breakdown.locationScore).toBe(4);
  });

  it("is 100% deterministic across repeated executions", () => {
    const input = {
      userSkills: ["TypeScript", "React", "Node.js"],
      roleText: "Full Stack Intern: React, TypeScript, PostgreSQL, Redis",
      roleLocation: "Hyderabad, India",
      preferredLocation: "Bengaluru",
      githubTopLanguages: ["TypeScript", "Python"],
      githubVerified: true,
    };

    const run1 = scoreRoleFit(input);
    const run2 = scoreRoleFit(input);
    expect(run1).toEqual(run2);
  });
});
