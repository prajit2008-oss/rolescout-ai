import type {
  ExperiencePreference,
  UserProfile,
  WorkArrangement,
} from "@/lib/schemas/agent";
import { extractSkillsFromText } from "@/lib/skills/extractor";

export const SAMPLE_RESUME_FILENAME = "Aarav_Kumar_BE_CSE_Resume.txt";
export const SAMPLE_RESUME_PUBLIC_PATH =
  "/sample-resume/Aarav_Kumar_BE_CSE_Resume.txt";

export const SAMPLE_RESUME_TEXT = `AARAV KUMAR
B.E. Computer Science & Engineering (2023 – 2027) | CGPA: 8.7 / 10
Location: Bengaluru / Chennai (Open to Remote)
GitHub: github.com/aarav-kumar-dev | Portfolio: aaravkumar.example.com

CAREER SUMMARY
Final-year Computer Science & Engineering undergraduate focused on Python backend services, TypeScript web applications, and relational database design. Seeking software engineering internships in backend or full-stack product teams.

TECHNICAL SKILLS
- Languages: Python, TypeScript, JavaScript, SQL, Java
- Backend & APIs: FastAPI, Node.js, REST APIs, PostgreSQL, Redis
- Frontend: React, Next.js, Tailwind CSS, HTML, CSS
- DevOps & Tools: Docker, Git, GitHub Actions, Linux, Pytest

ENGINEERING PROJECTS
1. CloudPulse Telemetry Gateway | Python, FastAPI, PostgreSQL, Docker
   - Designed schema-validated ingestion endpoints using Pydantic and PostgreSQL indexing to keep API latency consistent under burst test traffic.
   - Containerized local development and automated integration test suites with Docker and GitHub Actions.

2. CampusTrack Placement Analytics | React, TypeScript, Next.js, Tailwind CSS, SQL
   - Built an accessible multi-filter student opportunity dashboard with CSV/PDF tracker exports and deterministic skill-gap scoring.
   - Reduced bundle bloat by replacing heavy UI packages with modular semantic React components.

EXPERIENCE & LEADERSHIP
Software Contributor — University Open-Source Lab (Jan 2026 – Present)
- Maintained Python CLI automation scripts and PostgreSQL data-cleaning utilities used across 4 student lab projects.
- Reviewed pull requests for strict TypeScript compliance, API input validation, and unit test coverage.

CERTIFICATIONS & COURSEWORK
- Core Coursework: Data Structures & Algorithms, Database Management Systems, Computer Networks, Operating Systems
- Certifications: Postman API Fundamentals Student Expert, Docker Essentials`;

export const SAMPLE_STUDENT_PROFILE: UserProfile = {
  name: "Aarav Kumar",
  role: "B.E. CSE Student (Backend & Full-Stack)",
  education: "B.E. Computer Science & Engineering",
  course: "2023–2027 (CGPA 8.7)",
  experienceLevel: "student",
  skills: [
    "Python",
    "TypeScript",
    "JavaScript",
    "React",
    "Next.js",
    "FastAPI",
    "Node.js",
    "PostgreSQL",
    "SQL",
    "Docker",
    "Git",
    "REST APIs",
    "Tailwind CSS",
  ],
  preferredLocations: ["Bengaluru", "Chennai", "Remote"],
  preferredRoles: ["Backend Intern", "Full-Stack Intern", "Software Engineer Intern"],
  remotePreference: "any",
  interests: ["Backend Systems", "Web Engineering", "Developer Tools"],
  language: "en",
  tone: "concise",
};

export interface ParsedResumeProfile {
  name?: string;
  role?: string;
  education?: string;
  course?: string;
  experienceLevel?: ExperiencePreference;
  remotePreference?: WorkArrangement;
  skills: string[];
  preferredLocations: string[];
}

const KNOWN_CITIES = [
  "Bengaluru",
  "Bangalore",
  "Chennai",
  "Hyderabad",
  "Pune",
  "Mumbai",
  "Delhi",
  "Noida",
  "Gurugram",
  "Remote",
] as const;

export function parseResumeFieldsFromText(text: string): ParsedResumeProfile {
  const skills = extractSkillsFromText(text);
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  let detectedName: string | undefined;
  const firstLine = lines[0] ?? "";
  if (
    firstLine.length >= 3 &&
    firstLine.length <= 45 &&
    !/[@/:|]|\d/.test(firstLine) &&
    !/^(resume|curriculum vitae|cv|summary|skills)$/i.test(firstLine)
  ) {
    detectedName = firstLine
      .split(/\s+/)
      .map((w) =>
        w === w.toUpperCase() && w.length > 1
          ? `${w[0]}${w.slice(1).toLowerCase()}`
          : w
      )
      .join(" ");
  }

  const lower = text.toLowerCase();
  let education: string | undefined;
  if (/\bb\.?\s?e\.?\b|\bbachelor of engineering\b/i.test(text)) {
    education = "B.E. Engineering";
  } else if (/\bb\.?\s?tech\b|\bbachelor of technology\b/i.test(text)) {
    education = "B.Tech";
  } else if (/\bm\.?\s?tech\b|\bm\.?\s?s\.?\b/i.test(text)) {
    education = "Master's Student";
  } else if (/\bb\.?\s?sc\b|\bbca\b|\bmca\b/i.test(text)) {
    education = "Computer Science Graduate";
  }

  let course: string | undefined;
  if (/\bcomputer science|cse\b/i.test(text)) {
    course = "Computer Science & Engineering";
  } else if (/\binformation technology\b/i.test(text)) {
    course = "Information Technology";
  } else if (/\bai\b|artificial intelligence|data science/i.test(text)) {
    course = "AI & Data Science";
  }

  let experienceLevel: ExperiencePreference | undefined;
  if (/\bintern|undergraduate|student|2026|2027|2028\b/i.test(text)) {
    experienceLevel = "student";
  } else if (/\bfresher|graduate\b/i.test(text)) {
    experienceLevel = "fresher";
  } else if (/\bjunior|1\+?\s*year|2\+?\s*year/i.test(text)) {
    experienceLevel = "junior";
  }

  let remotePreference: WorkArrangement | undefined;
  if (lower.includes("open to remote") || lower.includes("remote")) {
    remotePreference = "any";
  }

  const preferredLocations: string[] = [];
  for (const city of KNOWN_CITIES) {
    const regex = new RegExp(`\\b${city}\\b`, "i");
    if (regex.test(text)) {
      const canonical = city === "Bangalore" ? "Bengaluru" : city;
      if (!preferredLocations.includes(canonical)) {
        preferredLocations.push(canonical);
      }
    }
  }

  return {
    name: detectedName,
    role: education ? `${education} Candidate` : undefined,
    education,
    course,
    experienceLevel,
    remotePreference,
    skills,
    preferredLocations,
  };
}

function decodePdfLiteralStrings(content: string): string {
  const chunks: string[] = [];
  const regex = /\(((?:\\.|[^\\)])*)\)\s*(?:Tj|'|")|\[((?:\\.|[^\]])*)\]\s*TJ/g;
  let match: RegExpExecArray | null = regex.exec(content);

  while (match !== null) {
    if (match[1]) {
      chunks.push(unescapePdfString(match[1]));
    } else if (match[2]) {
      const innerRegex = /\(((?:\\.|[^\\)])*)\)/g;
      let inner: RegExpExecArray | null = innerRegex.exec(match[2]);
      const parts: string[] = [];
      while (inner !== null) {
        if (inner[1]) {
          parts.push(unescapePdfString(inner[1]));
        }
        inner = innerRegex.exec(match[2]);
      }
      if (parts.length > 0) {
        chunks.push(parts.join(""));
      }
    }
    match = regex.exec(content);
  }

  return chunks.join("\n");
}

function unescapePdfString(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

async function tryInflateStream(bytes: Uint8Array): Promise<string | null> {
  if (typeof DecompressionStream === "undefined") {
    return null;
  }

  for (const format of ["deflate", "deflate-raw"] as const) {
    try {
      const ds = new DecompressionStream(format);
      const writer = ds.writable.getWriter();
      const bufferCopy = new Uint8Array(bytes.byteLength);
      bufferCopy.set(bytes);
      void writer.write(bufferCopy).then(() => writer.close());
      const reader = ds.readable.getReader();
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        if (value) {
          chunks.push(value);
        }
      }
      const total = chunks.reduce((sum, c) => sum + c.byteLength, 0);
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      return new TextDecoder("latin1").decode(merged);
    } catch {
      // Try next stream format
    }
  }

  return null;
}

export async function extractPdfTextInBrowser(
  buffer: ArrayBuffer
): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const rawLatin1 = new TextDecoder("latin1").decode(bytes);
  const decodedSegments: string[] = [decodePdfLiteralStrings(rawLatin1)];

  // Attempt native decompression on embedded FlateDecode streams
  let searchOffset = 0;
  let streamsChecked = 0;
  while (streamsChecked < 20) {
    const streamIdx = rawLatin1.indexOf("stream", searchOffset);
    if (streamIdx === -1) {
      break;
    }
    let dataStart = streamIdx + 6;
    if (rawLatin1[dataStart] === "\r" && rawLatin1[dataStart + 1] === "\n") {
      dataStart += 2;
    } else if (rawLatin1[dataStart] === "\n") {
      dataStart += 1;
    }
    const endIdx = rawLatin1.indexOf("endstream", dataStart);
    if (endIdx === -1 || endIdx <= dataStart) {
      break;
    }
    const slice = bytes.subarray(dataStart, endIdx);
    const inflated = await tryInflateStream(slice);
    if (inflated) {
      const extracted = decodePdfLiteralStrings(inflated);
      if (extracted.trim().length > 0) {
        decodedSegments.push(extracted);
      }
    }
    searchOffset = endIdx + 9;
    streamsChecked += 1;
  }

  return decodedSegments
    .filter((s) => s.trim().length > 0)
    .join("\n")
    .trim();
}

export async function extractTextFromResumeFile(file: File): Promise<{
  text: string;
  parsed: ParsedResumeProfile;
  warning?: string;
}> {
  const maxBytes = 4 * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      text: "",
      parsed: { skills: [], preferredLocations: [] },
      warning: "Resume file exceeds 4 MB limit.",
    };
  }

  const lowerName = file.name.toLowerCase();
  if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
    const buf = await file.arrayBuffer();
    const extracted = await extractPdfTextInBrowser(buf);
    const parsed = parseResumeFieldsFromText(extracted);
    if (extracted.trim().length < 20 || parsed.skills.length === 0) {
      return {
        text: extracted,
        parsed,
        warning:
          extracted.trim().length < 20
            ? "Could not extract plain text from this PDF (it may be scanned or custom-encoded). Try uploading a .txt resume or pasting text into Profile & Memory."
            : undefined,
      };
    }
    return { text: extracted, parsed };
  }

  const text = await file.text();
  const parsed = parseResumeFieldsFromText(text);
  return { text, parsed };
}
