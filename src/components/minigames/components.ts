import type { MinigameRegistration } from "./types";
import DebugTap from "./debugTap/Component";
import BugSquash from "./bugSquash/Component";
import BugSquashDemo from "./bugSquash/Demo";
import WordRain from "./wordRain/Component";
import WordRainDemo from "./wordRain/Demo";
import SpotTheBug from "./spotTheBug/Component";
import SpotTheBugDemo from "./spotTheBug/Demo";
import CommitMatch from "./commitMatch/Component";
import CommitMatchDemo from "./commitMatch/Demo";
import KeywordGuess from "./keywordGuess/Component";
import KeywordGuessDemo from "./keywordGuess/Demo";
import DeployMash from "./deployMash/Component";
import DeployMashDemo from "./deployMash/Demo";

/**
 * Component half of the registry. To add a minigame: add its definition to
 * `gameEngine/minigames/registry.ts` and one line here pointing at its folder.
 */
export const MINIGAME_COMPONENTS: Readonly<Record<string, MinigameRegistration>> = {
  debugTap: { Component: DebugTap },
  bugSquash: { Component: BugSquash, Demo: BugSquashDemo },
  wordRain: { Component: WordRain, Demo: WordRainDemo },
  spotTheBug: { Component: SpotTheBug, Demo: SpotTheBugDemo },
  commitMatch: { Component: CommitMatch, Demo: CommitMatchDemo },
  keywordGuess: { Component: KeywordGuess, Demo: KeywordGuessDemo },
  deployMash: { Component: DeployMash, Demo: DeployMashDemo },
};
