# 08 · Roadmap & orchestration playbook

Epic: **#15 DevLife v1.0 Launch: Fun, Feel & Balance**. Sub-issues #16–#59 carry native "blocked by" links; this file mirrors them for planning. If they disagree, GitHub wins: fix this file.

Post-launch minigame ideas (Precision Bar, Hold & Release, Whack-a-Bug) live in backlog issue #60, outside the epic.

Earlier work: #1 (v1.0 core loop epic) stays open only for #12 (shop art: `espressoShot.png` and `energyDrink.png` still missing; the owner generates them, per `docs/shop-art/antigravity-brief.md`).

## Issue map

| Code | # | Title | Blocked by | Owner |
| --- | --- | --- | --- | --- |
| F1 | #16 | Store slice refactor & dead-code cleanup | — | agent |
| F2 | #17 | Persistence schema v2 | F1 | agent |
| F3 | #18 | Balance simulator | — | agent |
| F4 | #19 | Motion foundation | F2 | agent |
| F5 | #20 | Feedback event layer (ADR-0006) | F1 | agent |
| C1 | #21 | Skill growth from doing | F3 | agent |
| C2 | #22 | Work Sessions & Crunch | F3 | agent |
| C3 | #23 | Early-game & economy rebalance | C1, C2, F3 | agent |
| C4 | #24 | Ladder, goals & grading retune | C3 | agent |
| C5 | #25 | Random Events expansion | F2 | agent |
| C6 | #26 | Perk pool redesign | F3 | agent |
| C7 | #27 | Forecast & unspent-Energy nudge | F4 | agent |
| J1 | #28 | Notification system (replaces toasts) | F4, F5 | agent |
| J2 | #29 | Micro-feedback | F4, F5 | agent |
| J3 | #30 | Week transition & recap redesign | J2 | agent |
| J4 | #31 | Reward reveals | J1 | agent |
| J5 | #32 | Sound & haptics | F2, F5 | agent |
| J7 | #33 | ~~Background music~~ (closed: no music in v1) | — | — |
| M1 | #34 | Focused Session framework (ADR-0005) | F2, F4, C2 | agent |
| M2 | #35 | Bug Squash | M1 | agent |
| M3 | #36 | Word Rain | M1 | agent |
| M4 | #55 | Spot the Bug | M1 | agent |
| M5 | #56 | Commit Match | M1 | agent |
| M6 | #57 | Keyword Guess | M1 | agent |
| M7 | #58 | Deploy Mash | M1 | agent |
| M8 | #59 | Proposal: soft-skill minigames (interviews, promotions) | owner input | **owner** (`needs-info`) |
| P1 | #37 | Achievements | F2, J4 | agent |
| P2 | #38 | Backgrounds & Challenge Modifiers | P1, C4 | agent |
| P3 | #39 | Minigame variants | M2, M3, P1 | agent |
| P4 | #40 | Run Log & Career History | F2 | agent |
| U1 | #41 | Header & navigation polish | F4 | agent |
| U2 | #42 | Dashboard agenda | C2, J2 | agent |
| U3 | #43 | Jobs screen UX | J1 | agent |
| U4 | #44 | Courses track view | C2 | agent |
| U5 | #45 | Shop UX | J1 | agent |
| U6 | #46 | Profile redesign | F4 | agent |
| U7 | #47 | Settings & save export/import | F2 | agent |
| U8 | #48 | Onboarding | U2, J3, M1 | agent |
| U9 | #49 | i18n completeness + parity test | — | agent |
| U10 | #50 | Accessibility pass | J1, J4, U8 | agent |
| Q1 | #51 | Docs consolidation | — | agent |
| Q2 | #52 | PWA & meta | — | agent |
| Q3 | #53 | Final balance sign-off | C4, C5, C6, M2–M7, P2 | agent |
| Q4 | #54 | Launch checklist | Q3, U10 | **owner** |

## Waves (recommended order, two at a time)

Each wave pairs two issues whose files barely overlap, so two subagents can run in parallel worktrees with low merge risk. Merge both before starting the next wave. Dependencies always win over this table.

| Wave | Pair | Why together |
| --- | --- | --- |
| 1 | F1 #16 · F3 #18 | Store vs new `src/sim/` |
| 2 | F2 #17 · U9 #49 | Persistence vs locale/generators (U9 must land before C2 touches the same generators) |
| 3 | F5 #20 · C1 #21 | Store emissions vs engine growth rules |
| 4 | F4 #19 · C2 #22 | CSS/primitives vs work engine + task cards |
| 5 | J1 #28 · C3 #23 | Notifications UI vs balance constants |
| 6 | J2 #29 · C5 #25 | Micro-feedback vs events deck |
| 7 | J4 #31 · C4 #24 | Reveals vs ladder/grading |
| 8 | M1 #34 · C6 #26 | Minigame framework vs perks |
| 9 | M2 #35 · M3 #36 | Separate minigame folders |
| 9b | M4 #55 · M5 #56 | Separate minigame folders |
| 9c | M6 #57 · M7 #58 | Separate minigame folders |
| 10 | J3 #30 · J5 #32 | Week sequence vs audio module |
| 11 | P1 #37 · P4 #40 | Achievements vs run log |
| 12 | P2 #38 · P3 #39 | Setup screen vs minigame variants |
| 13 | U1 #41 · U4 #44 | Header/nav vs courses route |
| 14 | U2 #42 · U5 #45 | Dashboard vs shop |
| 15 | U3 #43 · U6 #46 | Jobs vs profile |
| 16 | U7 #47 · C7 #27 | Settings vs forecast (C7 touches the header: start after U1) |
| 17 | U8 #48 · Q2 #52 | Onboarding vs PWA config |
| 18 | U10 #50 · Q1 #51 | A11y sweep vs docs |
| 19 | Q3 #53 | Alone: tunes everything |
| owner | #12, M8 #59, Q4 #54 | Human-gated (art, design input, launch) |

## Orchestration playbook

For an orchestrator agent dispatching subagents one or two at a time.

1. **Pick:** list startable tickets (open, no open blockers) with `gh api --paginate repos/valenvirzi/devLife/issues/15/sub_issues --jq '.[] | select(.state=="open" and .issue_dependencies_summary.blocked_by==0) | "#\(.number) \(.title)"'`. Prefer the next wave's pair. Skip `ready-for-human` tickets.
2. **Brief the subagent** (isolated worktree, branch `issue/<n>-<slug>` from up-to-date `main`) with: the issue number (it reads the issue with `gh issue view <n>`), the GDD sections the issue links, `GLOSSARY.md`, relevant ADRs, and the rule "update the GDD in the same PR if the design changes". The issue is the spec; the subagent does not need this playbook.
3. **Definition of done** for the subagent: every acceptance checkbox satisfied, `npm test` / `npm run lint` / `npm run build` green, PR opened against `main` with `Closes #<n>`, and a PR body listing deviations from the GDD and manual checks done (viewports and themes). Balance tickets attach the simulator report summary.
4. **Review:** run `/code-review` against the PR (Standards + Spec vs the issue). Fix small findings directly. Send larger ones back to the same subagent.
5. **Merge** (squash), confirm the issue closed, then update the status markers (`[new]` → `[live]`) in the GDD section if the PR didn't.
6. **Repeat.** After waves 4, 9 and 19, run the simulator on `main` and skim the report for regressions against the targets.
7. **Escalate to the owner** when: a ticket needs an asset (art), a design question is listed as open in `README.md`, or a balance target looks wrong rather than unmet.

## Durability & resume

A session can die at any moment (rate or usage limits) and be resumed by another provider. Nothing may exist only in a session's memory.

- **Commit and push after every meaningful step**, both orchestrator and subagents. A subagent pushes its branch after each completed sub-step (WIP commits are fine; squash-merge cleans them) and opens a **draft PR** right after its first push.
- **Claim:** when dispatching, add the `in-progress` label to the issue and comment `Started on branch issue/<n>-<slug>`. When merged, the PR's `Closes #<n>` closes it.
- **Progress log:** `docs/gdd/ORCHESTRATION_LOG.md` on `main`. The orchestrator appends one line per event (dispatched, PR opened, review findings, merged, blocked, escalated) with issue, branch, PR and short status, then commits and pushes it to `main` immediately.
- **Handoff notes:** a subagent that stops before finishing leaves a PR comment saying what's done, what's left and any gotchas.
- **Resume checklist** (any new session, any provider): `git fetch --all --prune` → read the last 20 lines of the log → `gh pr list --state open` → issues labelled `in-progress` → `git worktree list`. Continue in-flight work from its pushed branch and draft PR; restart only if nothing was pushed.

## Conflict hot spots

- `src/store/*`: F1 reshapes it; every later issue touches a slice. Keep store changes thin (call engine, emit feedback).
- `src/gameEngine/persistence.ts`: only F2 bumps the version. Later fields need a new version bump and migration test, coordinated one at a time.
- `src/components/job/JobTask.tsx` & `courses/CourseFinalProject.tsx`: C2 → M1 → U2/U4 in sequence.
- `src/components/navigation/Header.tsx`: U1 before C7.
- `src/locales/*/*.json`: many issues add keys; resolve conflicts by keeping both sides (the parity test from U9 catches gaps).
