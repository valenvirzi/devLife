/**
 * Original dev-themed lookalike pairs for Spot the Bug.
 * Every pair differs clearly in shape (not just colour) so it remains readable
 * without relying on colour alone, and uses theme tokens for styling.
 */

export type LookalikeTier = 1 | 2 | 3;

export type LookalikePairId =
  | "checkVsCross"
  | "bracesVsMismatch"
  | "fileVsCorrupt"
  | "parensVsBracket"
  | "branchVsBroken"
  | "promptVsAlert"
  | "strictEqVsNotEq"
  | "tagVsBackslash"
  | "semiVsColon";

export interface LookalikePair {
  id: LookalikePairId;
  tier: LookalikeTier;
  /** Accessible short label key under minigames:spotTheBug.pairs.<id> */
  normalLabel: string;
  bugLabel: string;
}

export const LOOKALIKE_PAIRS: readonly LookalikePair[] = [
  {
    id: "checkVsCross",
    tier: 1,
    normalLabel: "passing check",
    bugLabel: "failing cross",
  },
  {
    id: "bracesVsMismatch",
    tier: 1,
    normalLabel: "matched braces",
    bugLabel: "mismatched brace",
  },
  {
    id: "fileVsCorrupt",
    tier: 1,
    normalLabel: "clean file",
    bugLabel: "corrupt file",
  },
  {
    id: "parensVsBracket",
    tier: 2,
    normalLabel: "matched parens",
    bugLabel: "mismatched paren",
  },
  {
    id: "branchVsBroken",
    tier: 2,
    normalLabel: "clean branch",
    bugLabel: "broken merge",
  },
  {
    id: "promptVsAlert",
    tier: 2,
    normalLabel: "terminal prompt",
    bugLabel: "alert prompt",
  },
  {
    id: "strictEqVsNotEq",
    tier: 3,
    normalLabel: "strict equality",
    bugLabel: "broken equality",
  },
  {
    id: "tagVsBackslash",
    tier: 3,
    normalLabel: "closing tag",
    bugLabel: "inverted tag",
  },
  {
    id: "semiVsColon",
    tier: 3,
    normalLabel: "semicolon",
    bugLabel: "colon",
  },
];

/**
 * Selects the eligible lookalike pairs for a given round number (1-indexed).
 * Early rounds use clear Tier 1 pairs; mid rounds introduce Tier 2;
 * round 4+ focuses on subtler Tier 2-3 pairs.
 */
export function getPairsForRound(round: number): readonly LookalikePair[] {
  if (round <= 2) {
    return LOOKALIKE_PAIRS.filter((pair) => pair.tier === 1);
  }
  if (round === 3) {
    return LOOKALIKE_PAIRS.filter((pair) => pair.tier <= 2);
  }
  return LOOKALIKE_PAIRS.filter((pair) => pair.tier >= 2);
}
