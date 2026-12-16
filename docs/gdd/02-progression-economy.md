# 02 · Progression & economy

Numbers here describe the shipped code as of 2026-12-15, then the target design. The simulator ([`07`](07-tech-and-quality.md#balance-simulator)) is the judge: a number in this file is a starting point, the [targets](README.md#targets-the-numbers-that-define-balanced) are the contract.

## Known balance defects (found in code review, 2026-12-15)

Fix these first; several make goals unreachable or force a single strategy.

| # | Defect | Evidence | Direction |
| --- | --- | --- | --- |
| B1 | **Interns are paid $0** while living costs $40/Week. With $250 start, debt begins ~Week 7 and Bankruptcy hits ~Week 9 of a 13-Week internship. Trainee needs the same starting stats (≈100% skill match) and pays $150+, so Intern is a strictly dominated death trap. | `data/jobs.ts` LEVELS `intern.salaryFactor: 0` | Intern stipend ($75/$100 base for FE/BE, company-modified), 10× fewer applicants than Trainee, highest XP/learning; make it the safe "learn" path vs Trainee's "earn" path. |
| B2 | **`programmingSkills` never grows from working or studying.** It only comes from Shop items (max +42 across six tiers), the Code Craftsman perk (max +12) and some events (+1–2). It drives task progress *and* is a hard promotion gate (Senior 80, Lead 95). From a start of 10, reaching Lead depends on event luck. | `jobEngine.evaluatePromotionReadiness`, `ItemEffectsFunctions` | Completing Job Tasks and paid courses grants programmingSkills. Items and perks become accelerators, not the only source. |
| B3 | **Specializations cap below Lead requirements.** 4 course tiers: 10 + paid (5+10+15+20) + free (3+5+8+10) = 86 max frontEnd/backEnd, vs Lead's 95. teamLead needs 60 but only grows from courses. | `coursesGeneration.ts`, LEVELS `specializationFactor` | On-the-job growth: tenure grows the job's track specialization (and teamLead from Senior up). Re-tune requirements with the sim. |
| B4 | **Languages/frameworks only grow from courses.** Jobs never train the stack you use daily. | `jobEngine.processWeeklyJobTick` | Completing tasks grants small gains to the job's required languages/frameworks. |
| B5 | **Task tedium:** progress per tap = programmingSkills; required 75/225/675. A hard task at skill 60 = 12 taps; early easy task = 8 taps. | `taskGeneration.ts` | Work Sessions, 3–6 per task ([`01`](01-core-loop.md#work-sessions-change)). |
| B6 | **Final Project tedium:** progress per tap = learningSkills (10) vs 100×difficulty. A tier-4 project = 40 taps at start. | `finalProjectGeneration.ts` | Work Sessions, 3–8 per project. |
| B7 | ✅ **(fixed in C4)** **Market experience gates exceed run length.** Applying to Mid needs 156 Weeks of experience, Senior 261, Lead 365, while the target win is ~200 Weeks. Promotions ignore experience (tenure 8/13/26/39/52), so the market is useless late. | LEVELS `experienceWeeks` | Rescaled to Junior 20, Mid 70, Senior 130, Lead 190. Experience is now a hard gate: below 95% of the required Weeks the hire chance is 0, above it the chance is scaled by `0.05 + 0.95 × ratio²`. |
| B8 | **Big-tech stress spiral:** Senior focus stress = 25 × company modifier (up to 2.2) = 55/Week vs 15 recovery. | `companies.ts` `statImpactModifier` | Intended tension, but verify the sim shows a survivable path (lifestyle, perks, Decompress) and the UI forecasts it. |
| B9 | **Random Event repetition:** a 14-event deck firing every 6–10 Weeks gives ~25 events per 200-Week run, so repeats dominate. | `randomEvents.ts` | Deck of ~36 with stage gating and chains ([below](#random-events-live--change)). |
| B10 | **Final Project and task names are hardcoded English.** | `finalProjectGeneration.ts`, `taskGeneration.ts`, job template titles | Move to locale keys ([`06`](06-ux-screens.md#i18n)). |

## Skills & growth [change]

Skill families: **core** (programmingSkills, softSkills, learningSkills), **specializations** (frontEnd, backEnd, teamLead), **languages** (html, css, javaScript, typeScript, sql, java, python), **frameworks** (react, tailwind, nextJS, spring, django, node). All start at 10.

Target growth sources (each skill gets at least two sources, and at least one comes from *doing*):

| Skill | Doing (new) | Studying | Buying / luck |
| --- | --- | --- | --- |
| programmingSkills | +1 per completed Job Task (difficulty-scaled), +1 per paid course tier ≥ 3 | — | Items, Code Craftsman, events |
| softSkills | Job soft bonus (live), Mid+ tasks | — | Items, events |
| learningSkills | +1 per course (live), job learning bonus (live) | — | Items, perks, events |
| specializations | Tenure: +1 job track every 4 Weeks; teamLead from Senior | Courses (live) | Events |
| languages / frameworks | Task completion: +1 to a random required skill of the current job | Courses (live) | Events |

Skill values have **no hard cap**, but the UI scales bars to 100 and shows "Mastered" at ≥ 100.

## XP & levels [live]

`xpForNextLevel(L) = roundUp10(100 × L^1.3)`: L1→2 = 180 (first level special-cased in #53), L2→3 = 250, L5→6 = 810, L10→11 = 2000. Sources: task claims, course claims, weekly job XP (`learningBonus × 5`), events. Each level gives one Pending Upgrade, which opens a Perk Draft. Target: 15–25 levels per winning run, first level-up in Weeks 2–4.

## Career ladder [live → change]

Seniority: Intern → Trainee → Junior → Mid-Level → Senior → Lead. Families: Front-End, Backend (Java), Backend (Python). 12 companies with salary, stress, learning and prestige modifiers.

| Level | FE base $/wk | BE base $/wk | Contract | Focus stress | Promotion tenure / tasks |
| --- | --- | --- | --- | --- | --- |
| Intern | 75 | 100 | 13 wk | 2 | 8 / 2 |
| Trainee | 150 | 200 | 26 wk | 5 | 13 / 3 |
| Junior | 300 | 400 | — | 10 | 26 / 4 |
| Mid-Level | 600 | 800 | — | 15 | 39 / 5 |
| Senior | 900 | 1200 | — | 25 | 52 / 6 |
| Lead | 1125 | 1500 | — | 35 | — |

Promotion tenure/tasks table is now actually applied: it was keyed by display names (`Junior`) while jobs use level keys (`jr`), so every level silently used 26 Weeks / 4 tasks (C4 fix). Job Tasks now teach +1 programmingSkills regardless of difficulty (was +difficulty, which inflated skill past the ladder). B8: the sim shows 10–25% failures with lifestyle/perk/Decompress answers available; no change needed.

Ways up: **Conversion Offer** (contract end, good performance), **Request Promotion** (readiness checklist + approval roll, 4-Week cooldown on denial), **job market** (apply with visible hire chance). The design wants all three viable; B7 currently kills the third.

Job market [live]: 2 searches/Week, 3 results/search, 20% weekly expiry, bookmarks, filters, Skill Match % and Hire Chance %, 1 application per offer, −5 Focus on rejection with the biggest gap named.

Changes [new]: an **offer comparison** against the current job (salary Δ, stress Δ, growth Δ), shown on the card ([`06`](06-ux-screens.md#jobs)).

## Courses [live → change]

Free and paid tracks per skill. Tiers: languages and frameworks 5, specializations 4. Tier N needs tier N−1. Paid: $500×tier, +5×tier skill. Free: +2.5×tier skill (rounded up). Duration 2×tier Weeks. Energy per session 3+2×tier. Claiming gives XP 50×tier, +1 learningSkills, and the skill gains. The $500 first paid tier makes it a deliberate Week 10–15 purchase for an Intern saving its stipend.

Changes: Work Sessions (B6). A **recommended** badge on courses that close the next promotion's or goal's biggest gap. A track view that shows tiers and locks ([`06`](06-ux-screens.md#courses)). Re-tune cost vs early cash: the first paid course should be affordable around Week 10–15.

## Shop economy [live]

- **Passive Items:** 5 categories × 6 tiers ($120 → $5,200). Some have Weekly Upkeep. Resale at 50% reverts their stats.
- **Lifestyle Items:** Housing and Commute, 3 tiers each, upkeep $20–$180/wk. A higher tier replaces the lower one. Downgrading costs −10 Focus (never below 1).
- **Consumables:** Espresso Shot (+20⚡, $35), Mindful Walk (+20🧠, $40), Energy Drink (+40⚡ −10🧠, $55), Weekend Getaway (+35⚡ +35🧠, $150). Prices preserve consumables as useful recovery purchases without making them trivial against early-career cash.
- Changes: a "what changes if I buy this" preview (stat before → after, weekly net cash after) ([`06`](06-ux-screens.md#shop)). Shop art #12 is nearly done (2 images remain: `espressoShot.png`, `energyDrink.png`).

## Perks [live → change]

18 Perks in three buckets (Vitals & Growth, Career Market, Luck & Efficiency), Common/Rare at a 70/30 weight, stackable up to a max. Three-card draft per level.

Changes [new]:

- Grow to ~26 Perks. Add **trade-off perks** (e.g. *Workaholic*: +Energy recovery, +job stress; *Frugal*: −upkeep, −Focus recovery) and **build-defining Rares** (e.g. *Mentor*: teamLead grows 2× from tenure; *Side Hustle*: +$X/Week when Energy left over at week end).
- One **reroll** per draft (paid with Focus or a small cash cost) to fight bad draws.
- Replace weak filler (bookmark limit, expiration reduction) with more interesting effects, or fold them into one Career Market perk.
- The draft UI gets a card-flip reveal and a clear build summary ([`05`](05-feedback-and-juice.md#reward-ladder)).

## Random Events [live → change]

Live: 14 two-choice events in five categories, firing every 6–10 Weeks, avoiding the last 4, with preconditions (job, course, money, focus, week, experience). They block Advance until resolved.

Changes [new]:

- Grow to **~36 events**: early-game (unemployed, broke, first job), mid (team drama, side gigs, lifestyle), late (leadership, recruiters, burnout).
- **Stage gating** by Week and seniority. **Rarity** weights.
- **Chains:** 3–4 two-step storylines where a choice schedules a follow-up event a few Weeks later (e.g. a side project that later pays off or flops). This needs a `scheduledEvents` field in run state ([schema v2](07-tech-and-quality.md#persistence-schema-v2)).
- **Choice previews** show concrete effect chips (+$200, −10🧠) unless the event is flagged *mysterious*.
- Optional **third choice** unlocked by a stat threshold (e.g. soft skills ≥ 40 "Negotiate"), so the build matters in events.
