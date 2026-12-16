import type { ConversionOffer, Job } from "../gameEngine/interfaces/Job";
import type { PassiveItem } from "../gameEngine/interfaces/Item";
import type { PerkDefinition } from "../gameEngine/interfaces/Perk";
import type { AppliedRandomEventSummary } from "../gameEngine/interfaces/RandomEvent";
import type {
  ApplicationGap,
  JobApplicationOdds,
} from "../gameEngine/jobApplications";
import type {
  BuyShopItemErrorCode,
  ConsumeShopItemErrorCode,
  SellShopItemErrorCode,
} from "../gameEngine/shopEngine";
import type { DecompressErrorCode } from "../gameEngine/decompress";
import type { PerkDraftErrorCode } from "../gameEngine/perks";
import type { ResolveRandomEventErrorCode } from "../gameEngine/randomEvents";
import type { TaskRewardBreakdown } from "../gameEngine/jobEngine";

/** Shared shape for store actions that only report success or an error code. */
export type ActionResult = { success: boolean; error?: string };

export type DecompressActionResult =
  | { success: true; energySpent: number; focusGained: number }
  | { success: false; error: DecompressErrorCode };

export type BuyItemActionResult =
  | {
      success: true;
      costPaid: number;
      replacedLifestyleItem: PassiveItem | null;
    }
  | { success: false; error: BuyShopItemErrorCode };

export type SellItemActionResult =
  | {
      success: true;
      refund: number;
      focusPenaltyApplied: number;
      isLifestyleDowngrade: boolean;
    }
  | { success: false; error: SellShopItemErrorCode };

export type ConsumeItemActionResult =
  | {
      success: true;
      energyDelta: number;
      focusDelta: number;
      remainingQuantity: number;
    }
  | { success: false; error: ConsumeShopItemErrorCode };

export type ApplyJobActionResult =
  | { success: true; accepted: true; job: Job; odds: JobApplicationOdds }
  | {
      success: true;
      accepted: false;
      job: Job;
      odds: JobApplicationOdds;
      focusPenalty: number;
      biggestGap: ApplicationGap;
    }
  | { success: false; error: string };

export type WorkTaskActionResult =
  | {
      success: true;
      progressAdded: number;
      bonusProgress: number;
      wasCritical: boolean;
      critBonus: number;
      energySpent: number;
      isCompleted: boolean;
      sessionsCompleted: number;
      critSessions: number;
    }
  | { success: false; error: string };

export type WorkProjectActionResult =
  | {
      success: true;
      progressAdded: number;
      bonusProgressApplied: number;
      wasCritical: boolean;
      critBonus: number;
      energySpent: number;
      isCompleted: boolean;
      sessionsCompleted: number;
      critSessions: number;
    }
  | { success: false; error: string };

export type OpenPerkDraftActionResult =
  | { success: true; draft: PerkDefinition[] }
  | { success: false; error: PerkDraftErrorCode };

export type RerollPerkDraftActionResult =
  | { success: true; draft: PerkDefinition[]; focusSpent: number }
  | { success: false; error: PerkDraftErrorCode };

export type SelectPerkActionResult =
  | { success: true; perk: PerkDefinition; stackCount: number }
  | { success: false; error: PerkDraftErrorCode };

export type ClaimTaskActionResult =
  | ({
      success: true;
      leveledUp: boolean;
      skillsGained: Record<string, number>;
    } & TaskRewardBreakdown)
  | { success: false; error: string };

export type ClaimCourseActionResult =
  | {
      success: true;
      skillsGained: Record<string, number>;
      rewardExp: number;
      learningSkillGain: number;
    }
  | { success: false; error: string };

export type RequestPromotionActionResult =
  | {
      success: true;
      approved: true;
      promotedJob: Job;
      salaryRaise: number;
      approvalChancePercent: number;
    }
  | {
      success: true;
      approved: false;
      cooldownWeeks: number;
      approvalChancePercent: number;
    }
  | { success: false; error: string };

export type ConversionActionResult =
  | { success: true; offer: ConversionOffer }
  | { success: false; error: string };

export type ResolveRandomEventActionResult =
  | { success: true; summary: AppliedRandomEventSummary }
  | { success: false; error: ResolveRandomEventErrorCode };
