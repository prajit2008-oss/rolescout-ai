interface SkillDefinition {
  canonical: string;
  aliases: ReadonlyArray<string>;
}

export const CANONICAL_SKILLS: ReadonlyArray<SkillDefinition> = [
  { canonical: "JavaScript", aliases: ["javascript", "js", "ecmascript", "es6"] },
  { canonical: "TypeScript", aliases: ["typescript", "ts"] },
  { canonical: "Python", aliases: ["python", "py", "python3"] },
  { canonical: "Java", aliases: ["java"] },
  { canonical: "C++", aliases: ["c++", "cpp"] },
  { canonical: "C#", aliases: ["c#", "csharp", ".net", "dotnet"] },
  { canonical: "Go", aliases: ["golang"] },
  { canonical: "Rust", aliases: ["rust", "rustlang"] },
  { canonical: "Ruby", aliases: ["ruby", "ruby on rails", "ror"] },
  { canonical: "PHP", aliases: ["php", "laravel"] },
  { canonical: "Swift", aliases: ["swift", "swiftui"] },
  { canonical: "Kotlin", aliases: ["kotlin"] },
  { canonical: "Scala", aliases: ["scala"] },
  { canonical: "SQL", aliases: ["sql", "tsql", "pl/sql"] },
  { canonical: "HTML", aliases: ["html", "html5"] },
  { canonical: "CSS", aliases: ["css", "css3", "scss", "sass"] },
  { canonical: "Tailwind CSS", aliases: ["tailwind css", "tailwindcss", "tailwind"] },
  { canonical: "React", aliases: ["react", "reactjs", "react.js"] },
  { canonical: "Next.js", aliases: ["next.js", "nextjs"] },
  { canonical: "Vue.js", aliases: ["vue.js", "vuejs", "vue"] },
  { canonical: "Angular", aliases: ["angular", "angularjs"] },
  { canonical: "Svelte", aliases: ["svelte", "sveltekit"] },
  { canonical: "Node.js", aliases: ["node.js", "nodejs", "node"] },
  { canonical: "Express.js", aliases: ["express.js", "expressjs", "express"] },
  { canonical: "NestJS", aliases: ["nestjs", "nest.js"] },
  { canonical: "FastAPI", aliases: ["fastapi"] },
  { canonical: "Django", aliases: ["django"] },
  { canonical: "Flask", aliases: ["flask"] },
  { canonical: "Spring Boot", aliases: ["spring boot", "springboot"] },
  { canonical: "GraphQL", aliases: ["graphql"] },
  { canonical: "REST APIs", aliases: ["rest apis", "rest api", "restful", "rest"] },
  { canonical: "PostgreSQL", aliases: ["postgresql", "postgres", "psql"] },
  { canonical: "MySQL", aliases: ["mysql"] },
  { canonical: "MongoDB", aliases: ["mongodb", "mongo"] },
  { canonical: "Redis", aliases: ["redis"] },
  { canonical: "SQLite", aliases: ["sqlite"] },
  { canonical: "Prisma", aliases: ["prisma"] },
  { canonical: "Supabase", aliases: ["supabase"] },
  { canonical: "Firebase", aliases: ["firebase"] },
  { canonical: "Docker", aliases: ["docker", "dockerfile", "containers"] },
  { canonical: "Kubernetes", aliases: ["kubernetes", "k8s"] },
  { canonical: "AWS", aliases: ["aws", "amazon web services", "ec2", "s3", "lambda"] },
  { canonical: "Google Cloud", aliases: ["google cloud", "gcp", "google cloud platform"] },
  { canonical: "Azure", aliases: ["azure", "microsoft azure"] },
  { canonical: "Terraform", aliases: ["terraform"] },
  { canonical: "CI/CD", aliases: ["ci/cd", "cicd", "github actions", "jenkins", "gitlab ci"] },
  { canonical: "Linux", aliases: ["linux", "ubuntu", "bash", "shell"] },
  { canonical: "Git", aliases: ["git", "github", "gitlab"] },
  { canonical: "Machine Learning", aliases: ["machine learning", "ml"] },
  { canonical: "Deep Learning", aliases: ["deep learning", "dl"] },
  { canonical: "PyTorch", aliases: ["pytorch"] },
  { canonical: "TensorFlow", aliases: ["tensorflow", "tf"] },
  { canonical: "scikit-learn", aliases: ["scikit-learn", "sklearn"] },
  { canonical: "Pandas", aliases: ["pandas"] },
  { canonical: "NumPy", aliases: ["numpy"] },
  { canonical: "LangChain", aliases: ["langchain"] },
  { canonical: "LLM / GenAI", aliases: ["generative ai", "genai", "llms", "llm", "rag", "gemini", "openai"] },
  { canonical: "Data Structures & Algorithms", aliases: ["data structures", "algorithms", "dsa"] },
  { canonical: "Microservices", aliases: ["microservices", "microservice"] },
  { canonical: "Kafka", aliases: ["apache kafka", "kafka"] },
  { canonical: "RabbitMQ", aliases: ["rabbitmq"] },
  { canonical: "WebSockets", aliases: ["websockets", "websocket", "socket.io"] },
  { canonical: "Jest", aliases: ["jest"] },
  { canonical: "Playwright", aliases: ["playwright"] },
  { canonical: "Cypress", aliases: ["cypress"] },
  { canonical: "Vite", aliases: ["vite"] },
  { canonical: "Webpack", aliases: ["webpack"] },
  { canonical: "Elasticsearch", aliases: ["elasticsearch"] },
  { canonical: "Apache Spark", aliases: ["apache spark", "pyspark"] },
  { canonical: "Flutter", aliases: ["flutter", "dart"] },
  { canonical: "React Native", aliases: ["react native"] },
  { canonical: "Zod", aliases: ["zod"] },
  { canonical: "tRPC", aliases: ["trpc"] },
  { canonical: "Drizzle ORM", aliases: ["drizzle orm", "drizzle"] },
];

const ALIAS_TO_CANONICAL: ReadonlyMap<string, string> = (() => {
  const map = new Map<string, string>();
  for (const def of CANONICAL_SKILLS) {
    map.set(def.canonical.toLowerCase(), def.canonical);
    for (const alias of def.aliases) {
      map.set(alias.toLowerCase(), def.canonical);
    }
  }
  map.set("go", "Go");
  map.set("c", "C");
  return map;
})();

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

interface CompiledSkillPattern {
  canonical: string;
  regex: RegExp;
}

const COMPILED_PATTERNS: ReadonlyArray<CompiledSkillPattern> = CANONICAL_SKILLS.map(
  (def) => {
    const sortedAliases = [...def.aliases].sort((a, b) => b.length - a.length);
    const alternation = sortedAliases.map(escapeRegex).join("|");
    return {
      canonical: def.canonical,
      regex: new RegExp(
        `(?:^|[^a-z0-9+#.])(?:${alternation})(?=$|[^a-z0-9+#.])`,
        "i"
      ),
    };
  }
);

const GO_PROSE_REGEX =
  /(?:^|[^a-z0-9+#.])Go(?![\s]+(?:to|for|with|on|through|ahead|back|into|out)\b)(?=$|[^a-z0-9+#.])/;

export function normalizeSkillName(rawSkill: string): string | null {
  const trimmed = rawSkill.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const direct = ALIAS_TO_CANONICAL.get(trimmed.toLowerCase());
  if (direct) {
    return direct;
  }

  return trimmed;
}

export function extractSkillsFromText(text: string): string[] {
  if (text.trim().length === 0) {
    return [];
  }

  const found = new Set<string>();

  for (const pattern of COMPILED_PATTERNS) {
    if (pattern.regex.test(text)) {
      found.add(pattern.canonical);
    }
  }

  if (GO_PROSE_REGEX.test(text)) {
    found.add("Go");
  }

  return Array.from(found);
}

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

function computeLocationScore(
  roleLocation: string,
  preferredLocation: string
): number {
  const roleNorm = roleLocation.trim().toLowerCase();
  const prefNorm = preferredLocation.trim().toLowerCase();

  if (roleNorm.includes("remote") && (prefNorm === "" || prefNorm.includes("remote"))) {
    return 15;
  }

  const roleTokens = normalizeLocationTokens(roleLocation);
  const prefTokens = normalizeLocationTokens(preferredLocation);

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

export function scoreRoleFit(input: ScoreRoleFitInput): ScoreRoleFitResult {
  const userSkillMap = new Map<string, string>();
  for (const rawSkill of input.userSkills) {
    const normalized = normalizeSkillName(rawSkill);
    if (normalized) {
      userSkillMap.set(normalized.toLowerCase(), normalized);
    }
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

  const combinedRoleSkillsText = `${input.roleText}\n${normalizedGithubLangs.join(", ")}`;
  const extractedRoleSkills = extractSkillsFromText(combinedRoleSkillsText);

  const roleSkills: string[] = [];
  const roleSeen = new Set<string>();
  for (const skill of [...extractedRoleSkills, ...normalizedGithubLangs]) {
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

  const locationScore = computeLocationScore(
    input.roleLocation,
    input.preferredLocation
  );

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
