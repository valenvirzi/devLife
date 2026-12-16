import type { MinigameRegistration } from "./types";
import DebugTap from "./debugTap/Component";
import BugSquash from "./bugSquash/Component";
import BugSquashDemo from "./bugSquash/Demo";
import SpotTheBug from "./spotTheBug/Component";
import SpotTheBugDemo from "./spotTheBug/Demo";

/**
 * Component half of the registry. To add a minigame: add its definition to
 * `gameEngine/minigames/registry.ts` and one line here pointing at its folder.
 */
export const MINIGAME_COMPONENTS: Readonly<Record<string, MinigameRegistration>> = {
  debugTap: { Component: DebugTap },
  bugSquash: { Component: BugSquash, Demo: BugSquashDemo },
  spotTheBug: { Component: SpotTheBug, Demo: SpotTheBugDemo },
};
