import type { MinigameRegistration } from "./types";
import DebugTap from "./debugTap/Component";
import WordRain from "./wordRain/Component";
import WordRainDemo from "./wordRain/Demo";

/**
 * Component half of the registry. To add a minigame: add its definition to
 * `gameEngine/minigames/registry.ts` and one line here pointing at its folder.
 */
export const MINIGAME_COMPONENTS: Readonly<Record<string, MinigameRegistration>> = {
  debugTap: { Component: DebugTap },
  wordRain: { Component: WordRain, Demo: WordRainDemo },
};
