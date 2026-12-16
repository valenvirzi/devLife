# 01 · Core loop

Status legend for this doc: **[live]** shipped and matching the design · **[change]** shipped but the design changes it · **[new]** not built yet.

## The Week [live → change]

A Week is the turn. The player acts freely inside a Week, then presses **Advance Week** (centre FAB). `advanceWeek` (pure, `src/gameEngine/advanceWeek.ts`) then applies, in order:

1. Salary in, base living expenses ($40) and Weekly Upkeep out.
2. Energy recovers (`energyRecovery`, clamped to max).
3. Course deadline ticks down. If it expires with the Final Project incomplete: −10 Focus and the course is dropped.
4. Focus: `+focusRecovery − jobFocusStress − coursePenalty`.
5. Job Offers expire (20% each; bookmarked offers can be protected by perks).
6. Job tick: task deadline, missed-task strikes (3 strikes and you're fired), weekly job XP, soft/learning growth every 4 Weeks of tenure, contract end and Conversion Offer.
7. Burnout and Bankruptcy counters, then run-end checks (defeat first, then goal, then horizon).
8. Random Event roll (every 6–10 Weeks).

**Changes:**

- **Week transition [new]:** the Advance press plays a short, skippable sequence instead of an instant state swap: FAB spin, week counter flip, money and bars tween to new values, then the recap. Spec: [`05-feedback-and-juice.md`](05-feedback-and-juice.md#week-transition).
- **Unspent-Energy nudge [live]:** if Energy ≥ 50% of max *and* there is an incomplete Job Task or Final Project, the FAB shows a small badge ("⚡ 64 unspent"). The first press while the badge shows is still a plain advance; it never blocks. An onboarding hint explains it once.
- **Forecast [live]:** the header shows *next Week's* projected Focus and cash, so Burnout and debt are visible before they happen (pillar 4). When the projection is ≤ 0, the Focus bar gets a hatched "danger" segment.

## Vitals [live]

| Vital | Role | Start | Recovery/Week |
| --- | --- | --- | --- |
| Energy | Action budget for Work Sessions, Decompress | 100/100 | +15 |
| Focus | Burnout resistance; drained by job stress, failures, rejections | 100/100 | +15 − job stress |
| Cash | Pays expenses, courses, shop | $250 | salary − expenses |

**Decompress** [live]: 25 Energy → +15 Focus, any time, free. It is the escape valve, so it must always stay reachable from the Dashboard and from the Burnout warning.

## Work Sessions [change]

Today one tap = one progress increment equal to a skill stat, so a task takes 8–40 taps. That breaks pillar 1. The new model:

- **Work Session**: one action. It spends the activity's Energy cost and adds `sessionProgress`. The balance pass sets the numbers so a Job Task takes **3–6 sessions** and a Final Project **3–8**, scaling with skill so a strong player needs fewer.
  - Job Task progress scales with `programmingSkills` and the job's track skill match.
  - Final Project progress scales with `learningSkills` and the course tech skill.
  - New Job Tasks use 100 / 320 / 800 required progress for difficulty 1 / 2 / 3 (retuned in #53). New Final Projects use `175 * difficulty` required progress (#53). Existing in-progress saves keep their original progress and required-progress values; all session calculations read the stored values, so old work remains completable without a persistence migration.
- **Crunch** (long-press or a secondary "Work ×N" control): runs as many sessions as Energy allows, up to completion, in one action. The result is shown as one summary ("4 sessions · +312 progress · −40⚡"). Crunch never runs a Focused Session.
- **Focused Session**: an optional minigame round that costs the same Energy plus a little Focus, and adds bonus progress by grade. See [`03-minigames.md`](03-minigames.md).
- All three go through the same engine entry points (`workOnJobTask`, `workOnCourseFinalProject`) and the `bonusProgress` seam (ADR-0001/0005). Crits from the Lucky Break perk apply per session.

## Run arc [live → change]

1. **New Career Setup** [change]: name, Career Goal, **Background** [live], optional **Challenge Modifiers** [live]. See [`04-meta-progression.md`](04-meta-progression.md).
2. **Early game (Weeks 0–~30):** find a first job (Intern/Trainee), take free courses, survive cash. The design goal: the first offer is accepted by Week 6 with competent play, and a first-time player gets guided through it by onboarding.
3. **Mid game (~30–~150):** Junior to Mid-Level, lifestyle upgrades, perk build takes shape, Random Events bite.
4. **Late game (~150–250):** Senior/Lead, wealth or mastery, goal completion.
5. **End:** Scorecard. Then Continue Endless or start a new run. Achievements and themes persist.

## Career Goals [live → change]

| Goal | Win condition | Target median Week |
| --- | --- | --- |
| Climb to Lead | Hold any Lead role | ~189 (sim p50) |
| Financial Freedom | Cash ≥ $95,000 (was $50,000) | ~196 (sim p50) |
| Full-Stack Polyglot | frontEnd and backEnd specialization ≥ 95 (was 75) | ~165 (sim p50) |

The goal card on the Dashboard shows progress, the **next milestone** (next seniority, next quarter of the cash target, or the lagging specialization), and an estimated pace ("On pace for ~Week N", linear extrapolation, hidden before Week 8) [live, C4].

## Fail states [live]

- **Burnout:** Focus at 0 on a Week boundary gives a warning. Still 0 on the next boundary ends the run.
- **Bankruptcy:** cash < $0 for 3 consecutive Weeks, or cash < −$1,000 immediately.
- Both always surface as a blocking warning the Week before (recap modal plus header danger state) with the recovery options listed: Decompress, consumables, sell items, downgrade lifestyle.

## Scorecard & grading [live → change]

Current score (max ~105): seniority ≤ 30, net worth ≤ 25, level ≤ 10, skill mastery ≤ 10, tasks ≤ 10, courses ≤ 5, outcome bonus (goal +15, horizon +5). Grades (C4 retune; max score ~120 with tempo + mastery): S ≥ 114, A ≥ 94, B ≥ 62, C ≥ 35, else D. Competent wins score ~87–113, so they land mostly A with some B; S is rare. Defeats cap at B.

**Changes [new]:**

- **Tempo bonus [live, C4]:** goal achieved at Week ≤ 150 gives +10, falling linearly to 0 at Week 300 (goal victories only; `calculateTempoBonus`).
- **Challenge multiplier:** active Challenge Modifiers add score (see [`04`](04-meta-progression.md#challenge-modifiers-new)).
- **Minigame mastery:** up to +5 for an average Focused Session grade ≥ A (only if ≥ 10 rounds played; skipping minigames never costs score, it just forgoes the bonus). Engine hook `calculateMinigameMasteryBonus` is live and guarded; nothing feeds it until minigames ship.
- The Scorecard shows the breakdown per component with an animated reveal ([`05`](05-feedback-and-juice.md#reward-ladder)) and a **run timeline** of key moments ([`04`](04-meta-progression.md#career-history-live--change)).
- Thresholds are re-tuned so the competent simulator strategy lands mostly B–A, and S is hard.
