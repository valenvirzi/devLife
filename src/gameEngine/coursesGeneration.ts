import type { Course } from "./interfaces/Course";

const upgradeableTechs: string[] = [
  "specializations",
  "languages",
  "frameworks",
];

export const LANGUAGES: string[] = [
  "html",
  "css",
  "javaScript",
  "typeScript",
  "sql",
  "java",
  "python",
];

export const FRAMEWORKS: string[] = [
  "react",
  "nextJS",
  "tailwind",
  "spring",
  "django",
  "node",
];

export const SPECIALIZATIONS: string[] = [
  "frontEnd",
  "backEnd",
  "teamLead",
  "devOps",
  "gameDev",
];

export const coursePrefixes = {
  languages: [
    "Foundational",
    "Introductory",
    "Essential",
    "Advanced",
    "Mastering",
  ],
  frameworks: [
    "Getting Started with",
    "Modern",
    "Practical",
    "Deep Dive into",
    "Expert",
  ],
  specializations: [
    "Fundamentals of",
    "Core Concepts in",
    "Advanced Topics in",
    "Applied",
  ],
};

// Create a generic factory function
function generateCourses(technologies: string[], prefixes: string[]): Course[] {
  return technologies.flatMap((tech) => {
    return prefixes.map((prefix, index) => ({
      id: `${tech}-${index + 1}`,
      titlePrefix: prefix,
      cost: 400 * (index + 1),
      duration: 2 * (index + 1),
      progress: 0,
      difficulty: index + 1,
      statImpact: {
        energy: 10 + 2 * (index + 1),
      },
      skillImpact: {
        // TODO: Find a way to make the "tech" key dynamic and the key inside skillImpact too.
        languages: { tech: 5 * (index + 1) },
      },
      bought: false,
      completed: false,
    }));
  });
}

// Use the factory function for each category
const languagesCourses: Course[] = generateCourses(
  LANGUAGES,
  coursePrefixes.languages,
);
const frameworksCourses: Course[] = generateCourses(
  FRAMEWORKS,
  coursePrefixes.frameworks,
);
const specializationsCourses: Course[] = generateCourses(
  SPECIALIZATIONS,
  coursePrefixes.specializations,
);
