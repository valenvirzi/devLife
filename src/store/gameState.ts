import type { PersistedGameState } from "../gameEngine/initialRun";
import type { CareerSlice } from "./slices/careerSlice";
import type { LearningSlice } from "./slices/learningSlice";
import type { MetaSlice } from "./slices/metaSlice";
import type { MinigameSlice } from "./slices/minigameSlice";
import type { RunSlice } from "./slices/runSlice";
import type { ShopSlice } from "./slices/shopSlice";
import type { UiSlice } from "./slices/uiSlice";

/**
 * The public `useGameStore` shape: every persisted field plus the actions of the
 * six slices. Components only ever see this type, so slices can move freely.
 */
export interface GameState
  extends PersistedGameState,
    RunSlice,
    CareerSlice,
    LearningSlice,
    ShopSlice,
    MetaSlice,
    MinigameSlice,
    UiSlice {}
