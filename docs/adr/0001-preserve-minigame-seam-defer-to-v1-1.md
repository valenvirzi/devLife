# Preserve work-session bonus seam while deferring minigames to v1.1+

> Partly superseded by [ADR-0005](0005-minigames-as-optional-focused-sessions.md): minigames now ship in v1.0 as optional Focused Sessions through this same seam.

Interactive task and project minigames are intended to be a core fun pillar of DevLife, but building balanced, mobile-friendly minigames would block shipping a playable v1.0. We decided to cut minigames from v1.0 while deliberately keeping the `bonusProgress` / work-session resolution seam intact in the game engine so minigames can plug into job tasks and course final projects in v1.1+ without rewriting the core loop.

## Consequences

- Do not "simplify away" `bonusProgress` or bake work-session progress calculation directly into UI click handlers.
- v1.0 may still feed `bonusProgress` from roguelite **Perks** (e.g., Lucky Break critical progress bursts), exercising the exact seam minigames will later share.
