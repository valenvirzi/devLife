# Minigames ship in v1.0 as optional Focused Sessions

Partly supersedes ADR-0001. Playtesting the plan showed that the bare "Work" tap is the core interaction and too thin to carry the game, so minigames (starting with Bug Squash and Word Rain, drawn at random per session from a pool) come into v1.0. They are an **optional** Focused Session next to plain Work, not a replacement: plain Work always progresses at the base rate, and the minigame adds bonus progress by grade, costs a little extra **Focus**, and costs more on failure. We chose optional over mandatory so the run never gates on dexterity or accessibility, and so the Week stays fast for players who skip minigames.

## Consequences

- ADR-0001's `bonusProgress` seam is now the minigame integration point. It must stay the only way minigame results reach the engine.
- Grading, streaks and Focus costs are pure engine functions with tests. Minigame components only report a normalized `performance` in [0, 1].
- Skipping minigames forgoes a bonus but never costs score or progress.
