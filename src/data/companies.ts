export interface CompanyModifier {
  id: string;
  name: string;
  salaryModifier: number; // e.g., 1.2 for a 20% bonus
  statImpactModifier: number; // e.g., 1.5 for a more draining job
  learningSkillBonus: number; // A bonus to the learningSkill for the player, it will be low for Legacy Companies and it might be higher for others
  promotionBonusByExperience: number; // USD per week of experience that you earn when getting a promotion
  prestige: number; // Influences the amount of applicants for their job offers
}

export const COMPANIES: CompanyModifier[] = [
  {
    id: "startup_base",
    name: "EchoTech",
    salaryModifier: 0.8,
    statImpactModifier: 1.2,
    promotionBonusByExperience: 30,
    learningSkillBonus: 2,
    prestige: 0.3,
  },
  {
    id: "startup_money",
    name: "Apex Capital",
    salaryModifier: 1, // + 0.2
    statImpactModifier: 1.4, // + 0.2
    promotionBonusByExperience: 35, // + 3
    learningSkillBonus: 1.75,
    prestige: 0.5, // + 0.2
  },
  {
    id: "startup_health",
    name: "ZenithFlow",
    salaryModifier: 0.65, // - 0.15
    statImpactModifier: 1, // - 0.2
    promotionBonusByExperience: 25, // - 2
    learningSkillBonus: 2.2,
    prestige: 0.2, // - 0.1
  },
  {
    id: "legacy_base",
    name: "Capital Trust Co.",
    salaryModifier: 1.3,
    statImpactModifier: 0.8,
    promotionBonusByExperience: 65,
    learningSkillBonus: 0.5,
    prestige: 1.2,
  },
  {
    id: "legacy_money",
    name: "Global Financial Group",
    salaryModifier: 1.75,
    statImpactModifier: 1.5,
    promotionBonusByExperience: 80,
    learningSkillBonus: 0.3,
    prestige: 1.5,
  },
  {
    id: "legacy_health",
    name: "Fells Wargo",
    salaryModifier: 1.1,
    statImpactModifier: 0.6,
    promotionBonusByExperience: 55,
    learningSkillBonus: 0.7,
    prestige: 1,
  },
  {
    id: "bigtech_base",
    name: "Nanosoft",
    salaryModifier: 1.9,
    statImpactModifier: 1.8,
    promotionBonusByExperience: 55,
    learningSkillBonus: 0.8,
    prestige: 2.5,
  },
  {
    id: "bigtech_money",
    name: "Webflix",
    salaryModifier: 2.5,
    statImpactModifier: 2.2,
    promotionBonusByExperience: 70,
    learningSkillBonus: 0.6,
    prestige: 3.0,
  },
  {
    id: "bigtech_health",
    name: "Boogle",
    salaryModifier: 1.75,
    statImpactModifier: 1.4,
    promotionBonusByExperience: 45,
    learningSkillBonus: 1.2,
    prestige: 2.2,
  },
  {
    id: "midsize_base",
    name: "Fusion Dynamics",
    salaryModifier: 1.1,
    statImpactModifier: 1.0,
    promotionBonusByExperience: 40,
    learningSkillBonus: 1,
    prestige: 1.0,
  },
  {
    id: "midsize_money",
    name: "Growth Catalyst",
    salaryModifier: 1.5,
    statImpactModifier: 1.4,
    promotionBonusByExperience: 50,
    learningSkillBonus: 0.7,
    prestige: 1.2,
  },
  {
    id: "midsize_health",
    name: "Wellspring Tech",
    salaryModifier: 0.9,
    statImpactModifier: 0.75,
    promotionBonusByExperience: 35,
    learningSkillBonus: 1.25,
    prestige: 0.8,
  },
  // ... other companies like "Freelance", "Non-Profit", "Boutique Agency"
];
