export interface JobTemplate {
  id: string; // e.g., 'front_end_dev_jr'
  title: string;
  description: string;
  baseSalary: number;
  duration?: number; // Duration of the contract in weeks, optional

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
    mental: number;
    energy: number;
    learningSkills: number;
    softSkills?: number;
  };

  // The base promotion path for this job type
  basePromotions: string[]; // An array of JobTemplate IDs
}

// TODO: Find a way to refactor this templates into a dynamically generated array.
export const JOB_TEMPLATES: JobTemplate[] = [
  // frontEnd
  {
    id: "front_end_dev_intern",
    title: "Front-End Development Intern",
    description:
      "Your very first step into the professional tech world. You'll gain hands-on experience by assisting senior developers with basic tasks, learning the team's workflow, and soaking up as much knowledge as possible.",
    baseSalary: 0, // Unpaid or a very small stipend, a key difference from the Trainee role
    duration: 13, // Weeks (aka 3 Months)

    baseRequirements: {
      minExperience: 0,
      minProgrammingSkills: 0, // No prior skill is needed, this is the very beginning
      specializations: {
        frontEnd: 0,
      },
      languages: { html: 5, css: 5, javaScript: 5 }, // Very basic knowledge is a bonus, not a requirement
      frameworks: { react: 0 },
    },
    otherApplicants: 10000, // A very high number due to the lack of requirements
    baseStatImpact: {
      mental: -2, // Low stress, as you're not responsible for anything critical
      energy: -2, // Less demanding work
      learningSkills: 5, // Massive learning potential as you're starting from zero
    },
    basePromotions: ["front_end_dev_trainee"],
  },
  {
    id: "front_end_dev_trainee",
    title: "Trainee Front-End Developer",
    description:
      "You're a newcomer to web development, ready to learn the fundamentals. Your job is to assist the team, build basic features, and grow your skills under mentorship. This role is all about gaining foundational knowledge and practical experience.",
    baseSalary: 800,
    duration: 26,

    baseRequirements: {
      minExperience: 0, // Weeks
      minProgrammingSkills: 10,
      specializations: {
        frontEnd: 10,
      },
      languages: { html: 10, css: 10, javaScript: 10 },
      frameworks: { react: 0 },
    },
    otherApplicants: 5000,
    baseStatImpact: {
      mental: -5,
      energy: -5,
      learningSkills: 3,
    },
    basePromotions: ["front_end_dev_jr"],
  },
  {
    id: "front_end_dev_jr",
    title: "Junior Front-End Developer",
    description:
      "You'll be responsible for developing and maintaining user-facing features and ensuring the technical feasibility of UI/UX designs.",
    baseSalary: 1500,

    baseRequirements: {
      minExperience: 26, // Weeks (~ 6 Months)
      minProgrammingSkills: 25, // Higher programming skill required
      specializations: {
        frontEnd: 30, // A higher level of specialization
      },
      languages: {
        html: 50,
        css: 40,
        javaScript: 30,
        typeScript: 10, // Intro to TypeScript is often a junior requirement
      },
      frameworks: {
        react: 15, // Basic proficiency in a framework is expected
        tailwind: 10,
      },
    },
    otherApplicants: 2000, // Fewer applicants, as the requirements filter people out
    baseStatImpact: {
      mental: -10, // Higher responsibility means more mental strain
      energy: -10, // More demanding work
      learningSkills: 2, // Slower learning as the job is less about foundational skills and more about production
    },
    basePromotions: ["front_end_dev_mid"], // The career path remains the same
  },
  {
    id: "front_end_dev_mid",
    title: "Mid-Level Front-End Developer",
    description:
      "As a core team member, you'll independently develop complex features, participate in code reviews, and mentor junior developers. Your work will directly influence the technical direction of the product.",
    baseSalary: 3500,

    baseRequirements: {
      minExperience: 156, // Weeks (~ 3 Years)
      minProgrammingSkills: 50,
      specializations: {
        frontEnd: 60,
      },
      languages: {
        html: 80,
        css: 75,
        javaScript: 60,
        typeScript: 40,
      },
      frameworks: {
        react: 50,
        nextJS: 20,
        tailwind: 40,
      },
    },
    otherApplicants: 1000,
    baseStatImpact: {
      mental: -15,
      energy: -15,
      learningSkills: 2,
      softSkills: 2,
    },
    basePromotions: ["front_end_dev_senior"],
  },
  {
    id: "front_end_dev_senior",
    title: "Senior Front-End Developer",
    description:
      "You're a technical expert and a key leader on the team. You'll architect new features, set coding standards, and lead projects from conception to deployment. You are a mentor and a go-to person for complex technical challenges.",
    baseSalary: 6000,

    baseRequirements: {
      minExperience: 261, // Weeks (~ 5 Years)
      minProgrammingSkills: 80,
      specializations: {
        frontEnd: 90,
        backEnd: 20, // A senior FE dev often needs some backend knowledge
        devOps: 10, // Understanding of deployment pipelines is crucial
        teamLead: 15,
      },
      languages: {
        html: 90,
        css: 90,
        javaScript: 85,
        typeScript: 75,
        sql: 20, // Broader knowledge is expected
      },
      frameworks: {
        react: 85,
        nextJS: 65, // Proficiency in a full-stack framework is key
        tailwind: 75,
      },
    },
    otherApplicants: 150,
    baseStatImpact: {
      mental: -25,
      energy: -20,
      learningSkills: 1, // Slower learning as they are an expert
      softSkills: 4, // Huge emphasis on soft skills
    },
    basePromotions: ["front_end_dev_lead"],
  },
  {
    id: "front_end_dev_lead",
    title: "Lead Front-End Developer",
    description:
      "You are the technical and strategic leader of the front-end team. You will manage a small team of engineers, define technical roadmaps, and collaborate with product and design to set project goals. Your focus shifts from writing code to ensuring your team's success.",
    baseSalary: 9500,

    baseRequirements: {
      minExperience: 365, // Weeks (~ 7 Years)
      minProgrammingSkills: 95,
      specializations: {
        frontEnd: 99,
        backEnd: 40,
        devOps: 40,
        teamLead: 75, // High-level soft skills are now a core requirement
      },
      languages: {
        html: 99,
        css: 99,
        javaScript: 95,
        typeScript: 90,
        sql: 40,
      },
      frameworks: {
        react: 95,
        nextJS: 80,
        tailwind: 85,
      },
    },
    otherApplicants: 60,
    baseStatImpact: {
      mental: -35,
      energy: -30,
      learningSkills: 0,
      softSkills: 7,
    },
    basePromotions: [],
  },
  // backEnd
  // java
  {
    id: "back_end_dev_intern_java",
    title: "Backend Development Intern",
    description:
      "You're taking your first steps into server-side development. Your role is to assist with basic API routes, learn database queries, and contribute to simple backend tasks under mentorship.",
    baseSalary: 0,
    duration: 13, // 3 months
    baseRequirements: {
      minExperience: 0,
      minProgrammingSkills: 0,
      specializations: { backEnd: 0 },
      languages: { java: 5, sql: 5 },
      frameworks: { spring: 0 },
    },
    otherApplicants: 9000,
    baseStatImpact: {
      mental: -2,
      energy: -2,
      learningSkills: 5,
    },
    basePromotions: ["back_end_dev_trainee_java"],
  },
  {
    id: "back_end_dev_trainee_java",
    title: "Trainee Backend Developer",
    description:
      "You'll be building and maintaining API endpoints, handling basic data transactions, and working with server-side logic under the guidance of a senior team member.",
    baseSalary: 800,
    duration: 26,
    baseRequirements: {
      minExperience: 0,
      minProgrammingSkills: 10,
      specializations: { backEnd: 10 },
      languages: { java: 10, sql: 10, python: 5 },
      frameworks: { spring: 10 },
    },
    otherApplicants: 4500,
    baseStatImpact: {
      mental: -5,
      energy: -5,
      learningSkills: 3,
    },
    basePromotions: ["back_end_dev_jr_java"],
  },
  {
    id: "back_end_dev_jr_java",
    title: "Junior Backend Developer",
    description:
      "You are responsible for writing clean, efficient backend code and assisting in the design of new APIs. You'll work on key features and ensure data integrity within the system.",
    baseSalary: 1700,
    baseRequirements: {
      minExperience: 26, // 6 months
      minProgrammingSkills: 25,
      specializations: { backEnd: 30 },
      languages: { java: 30, sql: 30, python: 15 },
      frameworks: { spring: 30, django: 15 },
    },
    otherApplicants: 1800,
    baseStatImpact: {
      mental: -10,
      energy: -10,
      learningSkills: 2,
    },
    basePromotions: ["back_end_dev_mid"],
  },
  // python
  {
    id: "back_end_dev_intern_python",
    title: "Backend Development Intern",
    description:
      "You're taking your first steps into server-side development. Your role is to assist with basic API routes, learn database queries, and contribute to simple backend tasks under mentorship.",
    baseSalary: 0,
    duration: 13, // 3 months
    baseRequirements: {
      minExperience: 0,
      minProgrammingSkills: 0,
      specializations: { backEnd: 0 },
      languages: { python: 5, sql: 5 },
      frameworks: { django: 0 },
    },
    otherApplicants: 9000,
    baseStatImpact: {
      mental: -2,
      energy: -2,
      learningSkills: 5,
    },
    basePromotions: ["back_end_dev_trainee_python"],
  },
  {
    id: "back_end_dev_trainee_python",
    title: "Trainee Backend Developer",
    description:
      "You'll be building and maintaining API endpoints, handling basic data transactions, and working with server-side logic under the guidance of a senior team member.",
    baseSalary: 800,
    duration: 26,
    baseRequirements: {
      minExperience: 0,
      minProgrammingSkills: 10,
      specializations: { backEnd: 10 },
      languages: { python: 10, sql: 10, java: 5 },
      frameworks: { django: 10 },
    },
    otherApplicants: 4500,
    baseStatImpact: {
      mental: -5,
      energy: -5,
      learningSkills: 3,
    },
    basePromotions: ["back_end_dev_jr_python"],
  },
  {
    id: "back_end_dev_jr_python",
    title: "Junior Backend Developer",
    description:
      "You are responsible for writing clean, efficient backend code and assisting in the design of new APIs. You'll work on key features and ensure data integrity within the system.",
    baseSalary: 1700,
    baseRequirements: {
      minExperience: 26, // 6 months
      minProgrammingSkills: 25,
      specializations: { backEnd: 30 },
      languages: { python: 30, sql: 30, java: 15 },
      frameworks: { django: 30, spring: 15 },
    },
    otherApplicants: 1800,
    baseStatImpact: {
      mental: -10,
      energy: -10,
      learningSkills: 2,
    },
    basePromotions: ["back_end_dev_mid"],
  },
  // backend (java + python)
  {
    id: "back_end_dev_mid",
    title: "Mid-Level Backend Developer",
    description:
      "As a core team member, you'll independently design and implement complex backend systems. You'll perform code reviews, troubleshoot performance issues, and help set technical standards.",
    baseSalary: 4000,
    baseRequirements: {
      minExperience: 156, // 3 years
      minProgrammingSkills: 50,
      specializations: { backEnd: 60, devOps: 10 },
      languages: { sql: 60, java: 50, python: 50, javaScript: 10 },
      frameworks: { spring: 45, django: 45, node: 10 },
    },
    otherApplicants: 900,
    baseStatImpact: {
      mental: -15,
      energy: -15,
      learningSkills: 2,
      softSkills: 2,
    },
    basePromotions: ["back_end_dev_senior"],
  },
  {
    id: "back_end_dev_senior",
    title: "Senior Backend Developer",
    description:
      "You're a technical leader responsible for designing, building, and maintaining core backend infrastructure. You'll architect scalable systems, set best practices, and mentor junior and mid-level developers.",
    baseSalary: 7000,
    baseRequirements: {
      minExperience: 261, // 5 years
      minProgrammingSkills: 80,
      specializations: { backEnd: 90, devOps: 40, frontEnd: 15, teamLead: 15 },
      languages: {
        sql: 90,
        java: 80,
        python: 80,
        javaScript: 50,
        typeScript: 30,
      },
      frameworks: { spring: 85, django: 85, node: 50 },
    },
    otherApplicants: 120,
    baseStatImpact: {
      mental: -25,
      energy: -20,
      learningSkills: 1,
      softSkills: 4,
    },
    basePromotions: ["back_end_dev_lead"],
  },
  {
    id: "back_end_dev_lead",
    title: "Lead Backend Developer",
    description:
      "You are the strategic leader of the backend team. You'll define the technical roadmap, manage team members, and collaborate with product and design to ensure the seamless delivery of high-quality software.",
    baseSalary: 11000,
    baseRequirements: {
      minExperience: 365, // 7 years
      minProgrammingSkills: 95,
      specializations: { backEnd: 99, devOps: 60, teamLead: 75, frontEnd: 25 },
      languages: {
        sql: 95,
        java: 95,
        python: 95,
        javaScript: 85,
        typeScript: 70,
      },
      frameworks: { spring: 95, django: 95, node: 70 },
    },
    otherApplicants: 50,
    baseStatImpact: {
      mental: -35,
      energy: -30,
      learningSkills: 0,
      softSkills: 7,
    },
    basePromotions: ["architect"],
  },
  // gameDev
  // dataScience
];
