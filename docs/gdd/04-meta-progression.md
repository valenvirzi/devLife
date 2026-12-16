# 04 · Meta progression

Cross-run state lives in `CrossRunMetaState` and survives resets (ADR-0003). Meta progression gives every run a reason to exist, even a failed one, without permanent stat power creep. Unlocks are **sideways**: new options, looks and challenges, never raw stats.

## Achievements [live]

A single engine (`src/gameEngine/achievements.ts`, pure, modelled on `themeUnlocks.ts`) evaluates definitions against run + meta state after every action and Week. Each definition has: `id`, `category`, `tier` (bronze/silver/gold), `hidden?`, `progress(state) → {current, target}`, `reward?`.

**Theme unlocks become achievements.** The 8 theme milestones in `themeUnlocks.ts` turn into achievement definitions whose reward is the theme. `evaluateThemeUnlocks` becomes a thin adapter, then is removed. Existing `unlockedThemes` stay valid (migration keeps them).

Rewards: theme, minigame variant, Background, Challenge Modifier, or none (bragging). The launch list (~32) follows. The numbers are starting points; the simulator checks that most bronze unlocks happen in the first or second run.

| Category | Achievement | Condition | Reward |
| --- | --- | --- | --- |
| Career | First Paycheck | Accept first paid job | — |
| Career | Converted | Accept a Conversion Offer | Background: *Bootcamp Grad* |
| Career | Climber | Earn 1 promotion | Theme: Neo-Brutalism (live milestone) |
| Career | Mid-Life | Reach Mid-Level | Theme: Claymorphism (live) |
| Career | Lead by Example | Reach Lead | Background: *Career Switcher* |
| Career | Job Hopper | Hold 4 different companies in one run | — |
| Career | Survivor | Get fired and land a new job within 4 Weeks | — |
| Wealth | Rainy Day Fund | $5,000 cash | — |
| Wealth | Synthwave Money | $25,000 cash | Theme: Synthwave '84 (live) |
| Wealth | Collector | Own 5 Passive Items | Theme: Neumorphism (live) |
| Wealth | Penthouse | Own the top Housing tier | — |
| Wealth | Back from the Brink | Recover from 2 Weeks in debt | Challenge: *Recession* |
| Learning | Student | Complete 3 courses | Theme: Monokai (live) |
| Learning | Scholar | Complete 12 courses in one run | Background: *CS Graduate* |
| Learning | Polyglot | Any language ≥ 75 in 3 languages | — |
| Work | Ticket Machine | 10 Job Tasks | Theme: CRT Terminal (live) |
| Work | Crunch Lord | Complete a task in its final Week 5 times | — |
| Survival | One Year In | Reach Week 52 | Theme: Dracula (live) |
| Survival | Close Call | Clear a Burnout warning | — |
| Survival | Zen | Finish a run without a Burnout warning | Challenge: *Crunch Culture* |
| Minigame | Exterminator | Squash 200 bugs (lifetime) | Variant: Bug Squash *Night Shift* |
| Minigame | Zero Downtime | S grade in Bug Squash at difficulty 3 | Variant: Bug Squash *Prod Outage* |
| Minigame | Storm Chaser | S grade in Word Rain tier 5 | Variant: Word Rain *Downpour* |
| Minigame | Full Stack Fingers | Word Rain rounds in 6 different techs | Variant: Word Rain *Polyglot Pack* |
| Minigame | Needle in a Haystack | Find 7 bugs in one Spot the Bug round | — |
| Minigame | Photographic Memory | Combo of 20 in Commit Match | — |
| Minigame | Lexicon | Solve Keyword Guess in 2 guesses | — |
| Minigame | Ship It | S grade in Deploy Mash | — |
| Minigame | On Fire | Focus streak of 10 | — |
| Runs | Victory | Win any goal | Theme: Liquid Glass (live) |
| Runs | Hat Trick | Win all three goals (across runs) | Background: *Prodigy* |
| Runs | S-Tier | Get an S grade | — |
| Runs | Against the Odds | Win with 2+ Challenge Modifiers | — |
| Hidden | Rubber Duck Debugging | Own the Rubber Duck and complete 20 tasks | — |
| Hidden | Touch Grass | Use Decompress 30 times in one run | — |
| Hidden | Intern Forever | Spend 26 Weeks as an Intern | — |

**As built (#37):** `evaluateThemeUnlocks` is gone (no adapter); `evaluateAchievements` runs in the shared patch pipeline after every action and Week. A theme the player already owns marks its achievement unlocked silently (no reveal), so existing unlocks are kept. Run-scoped tracking lives in `RunStats` (`finalWeekTasks`, `duckTasks`, `conversions`, `internWeeks`, `quickRecoveries`, `debtRecoveries`, `burnoutWarnings`, `closeCalls`); minigame achievements read cross-run counters (`gradeS:<minigame>[:d<difficulty>]`, `spotBugsBigRound`, `commitCombo20`, `keywordIn2`). Reward ids: Backgrounds `bootcamp-grad`, `cs-graduate`, `career-switcher`, `prodigy`; Modifiers `recession`, `crunch-culture`; Variants `bugSquash:nightShift`, `bugSquash:prodOutage`, `wordRain:downpour`, `wordRain:polyglotPack` (Word Rain variants and the Backgrounds and Modifiers themselves are not built yet, so those rewards only fill the unlock lists for now). Back from the Brink is checked as "2+ consecutive debt Weeks, then back in the black" and counts once per recovery. The Achievements screen is a modal opened from Profile (no new route).

UI: an Achievements screen reached from Profile (grid of badges by category, progress rings on locked ones, hidden ones shown as "???"), plus the unlock reveal ([`05`](05-feedback-and-juice.md#reward-ladder)). Achievements unlock mid-run and stay unlocked whatever the run outcome.

## Unlockable Themes [live]

10 themes (2 default + 4 Dev Palettes + 4 UI-Style transformations) with design-token CSS (ADR-0004). Changes: unlock conditions migrate into Achievements (above). The Settings gallery shows the achievement that unlocks each locked theme. Themes also gain a **motion personality** token set ([`05`](05-feedback-and-juice.md#motion-tokens)).

## Backgrounds [live]

Chosen at New Career Setup. Each shifts the *start*, never adds permanent power. 2 available from the start, 4 unlocked by Achievements.

| Background | Start changes | Flavour | Unlock |
| --- | --- | --- | --- |
| Self-Taught | default stats, $250 | The baseline | default |
| Student Hustler | $150, learningSkills 16, one free course tier auto-unlocked | Courses first | default |
| Bootcamp Grad | frontEnd 25, html/css/js 20, $100, student-loan upkeep $25/wk for 52 Weeks | Fast start into FE, cash pressure | Converted |
| CS Graduate | programmingSkills 20, backEnd 20, sql/java/python 18, $0, loan upkeep $40/wk for 78 Weeks | Strong skills, broke | Scholar |
| Career Switcher | softSkills 30, $2,000, age 28, energyRecovery −3 | Money and people skills, less stamina | Lead by Example |
| Prodigy | All skills 15, 1 free Perk Draft at Week 0, focusMax −20 | Strong but fragile | Hat Trick |

Engine: `BackgroundDefinition` applied by `createInitialRunState` options; timed upkeep needs a `timedUpkeeps` field (schema v2). The Scorecard shows the Background.

**As built (#38):** definitions live in `src/gameEngine/runSetup.ts` (`BACKGROUNDS`, `applyBackgroundToPlayer`), applied through the `backgroundId` option of `createInitialRunState`; `startNewCareer` rejects locked ones (falls back to Self-Taught). Student loans are `timedUpkeeps` entries charged inside Weekly Upkeep by `advanceWeek` and counted down each Week. *Student Hustler's* "free course tier" is read as: every Course of difficulty 2 starts available without its tier-1 prerequisite (`isCourseAvailable(player, course, freeTier)`). *Prodigy's* free Perk Draft is one pending upgrade at Week 0. *Career Switcher* is age 28 (1,456 Weeks). Runs started outside the setup (tests, old saves) keep `backgroundId` empty and behave as Self-Taught. The sim takes `--background <id>`.

## Challenge Modifiers [live]

Optional toggles at setup that make the run harder for score.

| Modifier | Effect | Score |
| --- | --- | --- |
| Recession | −15 percentage points hire chance, −1 job search result | +8 |
| Crunch Culture | Job Focus stress ×1.3 | +8 |
| Inflation | Living expenses +$2 every 13 Weeks | +6 |
| No Safety Net | Bankruptcy grace 1 Week, floor −$300 | +10 |

The first one is available from the start (Inflation); the rest unlock through achievements. Effects go through the same pure engine paths (a `runModifiers` read helper, unit-tested).

**As built (#38):** `runModifiers(state | ids)` returns the effects (hire chance penalty, search-result penalty, stress multiplier, Inflation surcharge for a Week, Bankruptcy grace and floor, score bonus). Recession applies to application odds (not promotion or conversion checks) and the job search keeps at least 1 result; Crunch Culture rounds the multiplied stress; Inflation adds $2 per completed 13 Weeks to living expenses (shown in the Week recap and shop totals); No Safety Net uses 1 grace Week and a -$300 floor. Modifier bonuses are added to the Career Score (so they can lift the Grade). The Scorecard and history show the modifiers and their total bonus.

**Balance check (#38, `npm run sim -- --background <id>`, competent bot, 300 runs, seed 1):** win rate averaged over the three Goals is Self-Taught 66.7%, Student Hustler 71.7%, Bootcamp Grad 74.7%, CS Graduate 71.3%, Career Switcher 66.3%, Prodigy 69.7%, all within ±15 points of Self-Taught. Per Goal, Bootcamp Grad is strong for Full-Stack Polyglot (69% vs 37%) because its front-end head start fits that Goal; watch it in the #53 balance pass.

**Deviation:** the table above gave *No Safety Net* no unlock. It now unlocks through the *Survivor* achievement (get fired and land a new job within 4 Weeks), which had no reward.

## Career History [live]

Every finished run appends a Scorecard; Profile shows history, best grade, best run, and personal bests per Career Goal.

- **Run timeline:** the run state records key moments (`runLog`: job started or ended, promotion, course completed, event choice, perk taken, warnings, capped at 60 entries). The Scorecard and history detail render it as a vertical timeline ("Week 34 · Promoted to Junior at Boogle").
- **Personal bests** per goal (fastest win Week, best grade) shown in Career History and on the setup screen when picking a goal.
- History entries record Background, Modifiers, minigame stats, and `runLog` (old entries without these optional fields still render gracefully).
