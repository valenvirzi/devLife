import { uppercaseFirstLetterOfString } from "../utils/uppercaseFirstLetterOfString";

export interface JobTemplate {
  id: string; // e.g., 'front_end_dev_jr'
  title: string;
  description: string;
  baseSalary: number;
  duration?: number; // Duration of the contract in weeks, optional
  seniorityLevel: string;

  // Base requirements for this job type
  baseRequirements: {
    minExperience: number;
    minProgrammingSkills: number;
    specializations: Record<string, number>;
    languages: Record<string, number>;
    frameworks: Record<string, number>;
    softSkills?: number;
  };

  otherApplicants: number;

  // Base stat impact per turn
  baseStatImpact: {
    focus: number;
    energy: number;
    learningSkills: number;
    softSkills?: number;
  };

  // The base promotion path for this job type
  basePromotions: string[]; // An array of JobTemplate IDs
}
// Data-driven job templates generator
// The goal: keep the exported `JOB_TEMPLATES` shape while building templates
// from compact role/level definitions so it's easier to maintain and extend.

// TODO: Consider moving generation helpers to a small helper module if this
// file grows more.

function multiplyRecord(base: Record<string, number>, factor: number) {
  const out: Record<string, number> = {};
  for (const k in base) out[k] = Math.round((base[k] || 0) * factor);
  return out;
}

const LEVELS = [
  {
    key: "intern",
    title: "Intern",
    salaryFactor: 0,
    experienceWeeks: 0,
    progSkill: 0,
    specializationFactor: 0.05,
    applicantsFactor: 10,
    duration: 13,
    statImpact: { focus: 2, energy: 2, learningSkills: 5 },
    next: "trainee",
  },
  {
    key: "trainee",
    title: "Trainee",
    salaryFactor: 1,
    experienceWeeks: 0,
    progSkill: 10,
    specializationFactor: 0.1,
    applicantsFactor: 5,
    duration: 26,
    statImpact: { focus: 5, energy: 5, learningSkills: 3 },
    next: "jr",
  },
  {
    key: "jr",
    title: "Junior",
    salaryFactor: 2,
    experienceWeeks: 26,
    progSkill: 25,
    specializationFactor: 0.3,
    applicantsFactor: 2,
    duration: undefined,
    statImpact: { focus: 10, energy: 10, learningSkills: 2 },
    next: "mid",
  },
  {
    key: "mid",
    title: "Mid-Level",
    salaryFactor: 4,
    experienceWeeks: 156,
    progSkill: 50,
    specializationFactor: 0.6,
    applicantsFactor: 1,
    duration: undefined,
    statImpact: { focus: 15, energy: 15, learningSkills: 2, softSkills: 2 },
    next: "senior",
  },
  {
    key: "senior",
    title: "Senior",
    salaryFactor: 6,
    experienceWeeks: 261,
    progSkill: 80,
    specializationFactor: 0.9,
    applicantsFactor: 0.3,
    duration: undefined,
    statImpact: { focus: 25, energy: 20, learningSkills: 1, softSkills: 4 },
    next: "lead",
  },
  {
    key: "lead",
    title: "Lead",
    salaryFactor: 7.5,
    experienceWeeks: 365,
    progSkill: 95,
    specializationFactor: 0.95,
    teamLeadRequired: 60,
    applicantsFactor: 0.15,
    duration: undefined,
    statImpact: { focus: 35, energy: 30, learningSkills: 0, softSkills: 7 },
    next: null,
  },
];

type FamilyDef = {
  idPrefix: string; // e.g. front_end_dev
  titlePrefix: string; // e.g. Front-End Developer
  baseSalary: number;
  baseSpecializations: Record<string, number>;
  baseLanguages: Record<string, number>;
  baseFrameworks: Record<string, number>;
  baseApplicants: number;
};

const FAMILIES: FamilyDef[] = [
  {
    idPrefix: "front_end_dev",
    titlePrefix: "Front-End Developer",
    baseSalary: 150,
    baseSpecializations: { frontEnd: 100 },
    baseLanguages: { html: 100, css: 98, javaScript: 95, typeScript: 95 },
    baseFrameworks: { react: 93, tailwind: 90, nextJS: 90 },
    baseApplicants: 2000,
  },
  {
    idPrefix: "back_end_dev",
    titlePrefix: "Backend Developer",
    baseSalary: 200,
    baseSpecializations: { backEnd: 100 },
    baseLanguages: { sql: 95, java: 98, python: 98, javaScript: 90 },
    baseFrameworks: { spring: 92, django: 92, node: 90 },
    baseApplicants: 1800,
  },
];

export const JOB_TEMPLATES: JobTemplate[] = (function generate() {
  const templates: JobTemplate[] = [];

  for (const family of FAMILIES) {
    for (const level of LEVELS) {
      // For backend we keep language/framework variants for common stacks
      if (family.idPrefix === "back_end_dev") {
        const variants = ["java", "python"];
        for (const variant of variants) {
          const id = `${family.idPrefix}_${level.key}_${variant}`;
          const title = `${family.titlePrefix} (${uppercaseFirstLetterOfString(variant)})`;
          const salary = Math.round(family.baseSalary * level.salaryFactor);

          const specializations = multiplyRecord(
            family.baseSpecializations,
            level.specializationFactor || 0,
          );
          if (level.teamLeadRequired) {
            specializations.teamLead = level.teamLeadRequired;
          }
          const languages = {
            ...multiplyRecord(
              family.baseLanguages,
              level.specializationFactor || 0,
            ),
          };
          // bump the primary language for variant
          if (variant === "java") {
            languages.java = Math.max(
              languages.java || 0,
              Math.round(
                (family.baseLanguages.java || 10) *
                  (level.specializationFactor || 0) +
                  5,
              ),
            );
            languages.python = Math.max(0, languages.python - 30);
          }
          if (variant === "python") {
            languages.python = Math.max(
              languages.python || 0,
              Math.round(
                (family.baseLanguages.python || 10) *
                  (level.specializationFactor || 0) +
                  5,
              ),
            );
            languages.java = Math.max(0, languages.java - 30);
          }

          const frameworks = {
            ...multiplyRecord(
              family.baseFrameworks,
              level.specializationFactor || 0,
            ),
          };
          if (variant === "java") {
            frameworks.spring = Math.max(
              frameworks.spring || 0,
              Math.round(
                (family.baseFrameworks.spring || 10) *
                  (level.specializationFactor || 0),
              ),
            );
            frameworks.django = Math.max(0, frameworks.django - 30);
          }
          if (variant === "python") {
            frameworks.django = Math.max(
              frameworks.django || 0,
              Math.round(
                (family.baseFrameworks.django || 10) *
                  (level.specializationFactor || 0),
              ),
            );
            frameworks.spring = Math.max(0, frameworks.spring - 30);
          }

          templates.push({
            id,
            title,
            description: `${title}`,
            baseSalary: salary,
            duration: level.duration,
            seniorityLevel: level.title,
            baseRequirements: {
              minExperience: level.experienceWeeks,
              minProgrammingSkills: level.progSkill,
              specializations,
              languages,
              frameworks,
            },
            otherApplicants: Math.max(
              10,
              Math.round(family.baseApplicants * (level.applicantsFactor || 1)),
            ),
            baseStatImpact: level.statImpact,
            basePromotions: level.next
              ? [`${family.idPrefix}_${level.next}_${variant}`]
              : [],
          });
        }
      } else {
        // front-end (single variant)
        const id = `${family.idPrefix}_${level.key}`;
        const title = `${family.titlePrefix}`;
        const salary =
          Math.round(family.baseSalary * level.salaryFactor) ||
          (level.key === "intern"
            ? 0
            : Math.round(family.baseSalary * (level.salaryFactor || 1)));

        const specializations = multiplyRecord(
          family.baseSpecializations,
          level.specializationFactor || 0,
        );
        if (level.teamLeadRequired) {
          specializations.teamLead = level.teamLeadRequired;
        }
        const languages = multiplyRecord(
          family.baseLanguages,
          level.specializationFactor || 0,
        );
        const frameworks = multiplyRecord(
          family.baseFrameworks,
          level.specializationFactor || 0,
        );

        templates.push({
          id,
          title,
          description: `${title}`,
          baseSalary: salary,
          duration: level.duration,
          seniorityLevel: level.title,
          baseRequirements: {
            minExperience: level.experienceWeeks,
            minProgrammingSkills: level.progSkill,
            specializations,
            languages,
            frameworks,
          },
          otherApplicants: Math.max(
            10,
            Math.round(family.baseApplicants * (level.applicantsFactor || 1)),
          ),
          baseStatImpact: level.statImpact,
          basePromotions: level.next
            ? [`${family.idPrefix}_${level.next}`]
            : [],
        });
      }
    }
  }

  return templates;
})();
