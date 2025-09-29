import { roundDownTo2 } from "../utils/roundAuxFunctions";
import type { Course } from "./interfaces/Course";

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

interface GenerateConfig {
  skillCategoryKey: string;
  isFree?: boolean; // Optional parameter for free courses
}

// Factory function for generating Courses
function generateCourses(
  technologies: string[],
  prefixes: string[],
  config: GenerateConfig,
): Course[] {
  const { skillCategoryKey, isFree = false } = config;

  const freeMultiplier = isFree ? 0.5 : 1;

  return technologies.flatMap((tech) => {
    return prefixes.map((prefix, index) => {
      const difficultyFactor = index + 1;
      return {
        id: `${tech}-${difficultyFactor}-${isFree ? "free" : "paid"}`,
        titlePrefix: prefix,
        category: skillCategoryKey,
        tech: tech, // For later icon rendering
        cost: isFree ? 0 : Math.floor(400 * difficultyFactor),
        duration: 2 * difficultyFactor,
        difficulty: difficultyFactor,
        statImpact: {
          energy: 10 + Math.floor(2 * difficultyFactor),
        },
        skillImpact: {
          [skillCategoryKey]: {
            [tech]: roundDownTo2(5 * difficultyFactor * freeMultiplier),
          },
        },
      };
    });
  });
}

// Object with Courses categorized by technology
// Paid courses
export const COURSES: { [key: string]: Course[] } = {
  languagesCourses: generateCourses(LANGUAGES, coursePrefixes.languages, {
    skillCategoryKey: "languages",
  }),
  frameworksCourses: generateCourses(FRAMEWORKS, coursePrefixes.frameworks, {
    skillCategoryKey: "frameworks",
  }),
  specializationsCourses: generateCourses(
    SPECIALIZATIONS,
    coursePrefixes.specializations,
    {
      skillCategoryKey: "specializations",
    },
  ),
};

// Free courses
export const FREE_COURSES: { [key: string]: Course[] } = {
  languagesCourses: generateCourses(LANGUAGES, coursePrefixes.languages, {
    skillCategoryKey: "languages",
    isFree: true,
  }),
  frameworksCourses: generateCourses(FRAMEWORKS, coursePrefixes.frameworks, {
    skillCategoryKey: "frameworks",
    isFree: true,
  }),
  specializationsCourses: generateCourses(
    SPECIALIZATIONS,
    coursePrefixes.specializations,
    {
      skillCategoryKey: "specializations",
      isFree: true,
    },
  ),
};
