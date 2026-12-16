export type PerkRarity = "common" | "rare";

export type PerkBucket = "vitalsGrowth" | "careerMarket" | "luckEfficiency";

export interface PerkStatModifiers {
  energyMax?: number;
  focusMax?: number;
  energyRecovery?: number;
  focusRecovery?: number;
  programmingSkills?: number;
  softSkills?: number;
  learningSkills?: number;
  maxJobSearchTries?: number;
  maxJobSearchResults?: number;
  goodFitChance?: number;
  bookmarkedJobsLimit?: number;
  jobExpirationReductionFactor?: number;
}

export interface PerkEffectModifiers {
  /** Additive XP multiplier bonus (e.g. 0.15 = +15% XP from all sources). */
  xpGainBonusPercent?: number;
  /** Probability [0..1] for Lucky Break critical 2x work progress via bonusProgress. */
  critChance?: number;
  /** Additive percentage points to Job Offer hire chance (e.g. 10 = +10%). */
  interviewOddsBonusPercent?: number;
  /** Additive percentage points to Promotion approval chance (e.g. 12 = +12%). */
  promotionOddsBonusPercent?: number;
  /** Energy cost reduction on Job Task and Course Final Project work sessions. */
  workEnergyCostReduction?: number;
  /** Weekly job Focus stress reduction (negative values increase job stress). */
  jobStressReduction?: number;
  /** Multiplicative weekly salary boost (e.g. 0.08 = +8%). */
  salaryBoostPercent?: number;
  /** Multiplicative weekly upkeep discount (e.g. 0.25 = -25% Weekly Upkeep, capped at 0.75). */
  upkeepReductionPercent?: number;
  /** Bonus cash earned at Week end when Energy >= SIDE_HUSTLE_MIN_ENERGY. */
  sideHustleBonusCash?: number;
  /** Multiplier for teamLead specialization growth from Senior+ tenure (1 = normal, 2 = 2x). */
  teamLeadTenureBonus?: number;
  /** Extra Focus restored when using Decompress. */
  decompressFocusBonus?: number;
  /** Multiplicative discount on paid Course enrollment cost (e.g. 0.25 = -25%, capped at 0.5). */
  courseDiscountPercent?: number;
}

export interface PerkDefinition {
  id: string;
  bucket: PerkBucket;
  rarity: PerkRarity;
  maxStacks: number;
  /** Marks trade-off perks that combine an upside with a downside. */
  isTradeOff?: boolean;
  nameKey: string;
  descriptionKey: string;
  effectSummaryKey: string;
  statModifiers?: PerkStatModifiers;
  effectModifiers?: PerkEffectModifiers;
}

export interface AggregatedPerkEffects {
  xpGainBonusPercent: number;
  critChance: number;
  interviewOddsBonusPercent: number;
  promotionOddsBonusPercent: number;
  workEnergyCostReduction: number;
  jobStressReduction: number;
  salaryBoostPercent: number;
  upkeepReductionPercent: number;
  sideHustleBonusCash: number;
  teamLeadTenureBonus: number;
  decompressFocusBonus: number;
  courseDiscountPercent: number;
}
