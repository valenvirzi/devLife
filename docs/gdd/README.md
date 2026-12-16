# DevLife: Game Design Document

This is the design source of truth for DevLife. **Write it here before you code it.** Each GitHub issue implements one slice of a section below and links to it. When an implementation changes a design decision, the same PR updates the section.

- Vocabulary: [`GLOSSARY.md`](../../GLOSSARY.md). Use its terms in code, issues and copy.
- Architecture decisions: [`docs/adr/`](../adr/). ADR-0005 (minigames) and ADR-0006 (feedback layer) come from this document.
- Work tracking: GitHub epic **"DevLife v1.0 Launch: Fun, Feel & Balance"** and its sub-issues. [`08-roadmap.md`](08-roadmap.md) holds the dependency graph and the orchestration playbook.

## Vision

DevLife is a **career roguelite about being a developer**. You start at 18 with $250 and ten points in everything. Every week you spend a small budget of **Energy** on work and study, protect your **Focus**, and pay your bills. Then you hit **Advance Week** and live with the consequences. A run is a career: scrappy internship, first real job, promotions, burnout scares, lucky breaks. It ends in a graded **Career Scorecard** and leaves something behind for the next run.

## Design pillars

Every feature must serve at least one pillar. When two designs compete, the pillar order breaks the tie.

1. **Every week is a decision.** A week asks for 1–3 meaningful choices (work vs study vs recover vs spend) and takes 10–30 seconds of real time. Busywork (repetitive taps, dead weeks, forced reading) is a bug.
2. **Feel every number.** Every gain or loss is seen, heard and felt at the moment it happens and in the place it happens. A change the player can't notice might as well not exist.
3. **Runs tell stories.** Random Events, Perks, Backgrounds and the job market make runs differ. The Scorecard and Career History retell them.
4. **Fair pressure.** Burnout and Bankruptcy are always telegraphed at least one Week ahead, and there is always a way out (Decompress, resale, cheaper lifestyle).
5. **Mobile-first, snackable.** It plays one-handed on a phone in short sessions, and it also looks good on desktop.

## Targets (the numbers that define "balanced")

The balance simulator ([`07-tech-and-quality.md`](07-tech-and-quality.md#balance-simulator)) checks these. A balance PR passes when its simulator report lands inside them.

| Metric | Target |
| --- | --- |
| Typical winning run (goal achieved), competent strategy | **150–250 Weeks** (median ≈ 200) |
| Career Horizon (forced end, non-endless) | 520 Weeks (unchanged) |
| Real time per Week, median | 10–30 s |
| First job offer accepted (competent strategy) | by Week 6 |
| First level-up | Week 2–4 |
| Level-ups per run (to goal) | 15–25 |
| Run failure rate, competent strategy | 10–25% (pressure is real but fair) |
| Run failure rate, random strategy | > 60% |
| Each Career Goal's median weeks to win | within ±20% of the other goals |
| Job Task completion | 3–6 Work Sessions |
| Course Final Project completion | 3–8 Work Sessions |

## Sections

Read the section your issue names; the rest is optional context.

| File | Covers |
| --- | --- |
| [`01-core-loop.md`](01-core-loop.md) | The Week loop, Vitals, Work Sessions, run arc, goals, fail states, grading |
| [`02-progression-economy.md`](02-progression-economy.md) | Skills and growth, XP/levels, career ladder, courses, shop economy, Perks, Random Events, **known balance defects** |
| [`03-minigames.md`](03-minigames.md) | Focused Sessions, the minigame roster and pools, grades, streaks, backlog |
| [`04-meta-progression.md`](04-meta-progression.md) | Achievements, Unlockable Themes, Backgrounds, Challenge Modifiers, Career History |
| [`05-feedback-and-juice.md`](05-feedback-and-juice.md) | Feedback layer, Notifications (toast redesign), micro-feedback, reward ladder, animation catalogue, sound, haptics |
| [`06-ux-screens.md`](06-ux-screens.md) | Per-screen review and redesign, onboarding, settings, accessibility, i18n |
| [`07-tech-and-quality.md`](07-tech-and-quality.md) | Architecture rules, persistence schema v2, simulator, testing, tech debt |
| [`08-roadmap.md`](08-roadmap.md) | Phases, issue map, dependency graph, orchestration playbook |

## Decisions log (from the 2026-12-15 planning session)

- Minigames come into v1.0 as **optional Focused Sessions**: plain Work always works. The launch set is **Bug Squash, Word Rain, Spot the Bug, Commit Match, Keyword Guess and Deploy Mash**, drawn at random per session from the context's pool. Rounds last 10–20 s (Keyword Guess ≤ 60 s). They give grades and streaks, can be unlocked through Achievements, and a failed round costs Focus. Precision Bar, Hold & Release and Whack-a-Bug are post-launch backlog. Concepts inspired by existing games keep only the mechanic, with original names and art. This partly supersedes ADR-0001 (see ADR-0005).
- Typical winning run: 150–250 Weeks. The 520-Week horizon stays.
- In scope for launch: sound and haptics, onboarding, Achievements, Backgrounds and Challenge Modifiers.
- Animation library: **Motion** (`motion` package) is approved as a runtime dependency.
- Redesigns are welcome. Toasts are replaced by the Notification system.
- No background music in v1 (SFX and haptics only).
- Word Rain on phones uses a tap mode (Word Catch) with typo and cross-tech decoys, tuned to be as hard as typing.
- The tester shortcut (4 taps on the settings gear unlocks all themes) stays until shortly before launch. The owner decides when it goes.
- Shop art is generated by the owner in Antigravity. Agents write prompts, process the images and add tests (#12).

## Open questions (owner to answer; do not guess)

- More minigame concepts (owner will provide). The framework must make adding one cheap.
- Soft-skill minigames for job interviews and promotion reviews (and a calm Decompress minigame): the owner picks from the concepts in [`03-minigames.md`](03-minigames.md#proposed-soft-skill-contexts-owner-review).
