import { roundUpToNearestMultiple } from "../utils/roundAuxFunctions";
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
    "foundational",
    "introductory",
    "essential",
    "advanced",
    "mastering",
  ],
  frameworks: [
    "gettingStartedWith",
    "modern",
    "practical",
    "deepDiveInto",
    "expert",
  ],
  specializations: [
    "fundamentalsOf",
    "coreConceptsIn",
    "advancedTopicsIn",
    "applied",
  ],
};

interface GenerateConfig {
  skillCategoryKey: string;
  isFree?: boolean;
}

function generateCourses(
  technologies: string[],
  prefixes: string[],
  config: GenerateConfig,
): Record<string, Course[]> {
  const { skillCategoryKey, isFree = false } = config;

  const FREE_COURSE_SKILL_MODIFIER = isFree ? 0.5 : 1;

  const COURSE_BASE_COST = 400;
  const COURSE_BASE_DURATION = 2;
  const COURSE_BASE_ENERGY_IMPACT = 10;
  const COURSE_BASE_FOCUS_IMPACT = 10;
  const COURSE_ENERGY_MODIFIER = 2;
  const COURSE_FOCUS_MODIFIER = 2;
  const COURSE_BASE_SKILL_IMPACT = 5;
  const COURSE_XP_BASE_REWARD = 50;

  const result: Record<string, Course[]> = {};

  technologies.forEach((tech) => {
    result[tech] = prefixes.map((prefix, index) => {
      const difficultyFactor = index + 1;
      return {
        id: `${tech}-${difficultyFactor}-${isFree ? "free" : "paid"}`,
        titlePrefix: prefix,
        category: skillCategoryKey,
        tech: tech, // For later icon rendering
        cost: isFree ? 0 : Math.floor(COURSE_BASE_COST * difficultyFactor),
        duration: COURSE_BASE_DURATION * difficultyFactor,
        difficulty: difficultyFactor,
        statImpact: {
          energy:
            COURSE_BASE_ENERGY_IMPACT +
            Math.floor(COURSE_ENERGY_MODIFIER * difficultyFactor),
          focus:
            COURSE_BASE_FOCUS_IMPACT +
            Math.floor(COURSE_FOCUS_MODIFIER * difficultyFactor),
        },
        skillImpact: {
          [skillCategoryKey]: {
            [tech]: roundUpToNearestMultiple(
              COURSE_BASE_SKILL_IMPACT *
                difficultyFactor *
                FREE_COURSE_SKILL_MODIFIER,
              1,
            ),
          },
        },
        rewardExp: COURSE_XP_BASE_REWARD * difficultyFactor,
      };
    });
  });

  return result;
}

// Object with Courses categorized by technology
// Paid courses
export const COURSES: {
  languagesCourses: Record<string, Course[]>;
  frameworksCourses: Record<string, Course[]>;
  specializationsCourses: Record<string, Course[]>;
} = {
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
export const FREE_COURSES: {
  languagesCourses: Record<string, Course[]>;
  frameworksCourses: Record<string, Course[]>;
  specializationsCourses: Record<string, Course[]>;
} = {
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
