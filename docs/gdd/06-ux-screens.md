# 06 · UX & screens

Shell: sticky Header (name, level/XP, cash, week, Energy and Focus bars), routed page, bottom NavBar with the Advance Week FAB. Global modals: Week recap, Random Event, Perk Draft, Conversion Offer, Scorecard. Routes: `/` Dashboard, `/job`, `/courses`, `/shop`, `/player` Profile, `/settings`.

Every screen redesign uses the shared surface primitives (`.ui-card`, `.ui-surface`, `.ui-button-*`; ADR-0004) and is checked in all 10 themes at 375 px and 1280 px.

## Header & navigation [live]

- **Compact on scroll:** after 48 px of scroll the header collapses to one row (settings gear · level ring · cash · week · upgrade badge when pending · mini Energy and Focus bars). It returns to the full header only at 24 px or less, so it does not flicker at the threshold. At 375 px the compact header is at most 72 px tall. Switching fades in 180 ms, and is instant with reduced motion. Today the full header eats ~40% of a phone screen.
- **Forecast** markers on the vitals bars ([`01`](01-core-loop.md#the-week-live--change)): **[new]**, built with the forecast issue (#27), not here.
- **Pending upgrade badge:** keeps its place and count. The infinite `animate-pulse` is replaced by a shimmer: a light sweep every 3.6 s, resting for the rest of the cycle. It is off with reduced motion.
- **Storage warning:** the pulsing "click here" icon is gone from the header. The text stays in **Settings** (a card above Reset, always shown). Until the player acknowledges it, the card is styled as a warning. It is also shown once at the first career setup, a stand-in for onboarding until that is built (acknowledgement is device-wide, meta state).
- **NavBar:** a sliding active pill (280 ms glide, none with reduced motion) styled only with theme tokens. The inline `THEMES[theme].colors` read is removed.
- **FAB states:** one state at a time (pure rules in `src/week/fabState.ts`):
  - **idle:** Advance Week.
  - **badge:** `⚡ N unspent` above the FAB when Energy is at least 50% of max and an incomplete Job Task or Final Project is open ([`01`](01-core-loop.md#the-week-live--change)). It is still a plain advance and never blocks. The badge is built here (#41); the one-time onboarding hint for it stays with #27.
  - **disabled:** the FAB cannot advance; the reason is in the tooltip and in `aria-describedby` (run ended, scorecard, week warning, Random Event, Conversion Offer, Perk Draft). No badge is shown while disabled.
  - **advancing:** the sequence is playing (`aria-busy`). A tap skips it, and the icon spins 180° per advance.
- **Settings gear** keeps the tester shortcut until the owner removes it (pre-launch checklist). Both header modes use the same handler, and the rule lives in `headerBehavior.ts` with tests.

## Dashboard [live]

Today: goal card, weekly outlook, consumables strip, course and job summaries.

Redesign: **"This Week" agenda first.**

1. **Agenda card:** ordered list of what needs attention, each with an inline action: "Task *Patch Security Flaw* due in 1 wk · 2 sessions left [Work]", "Final Project 40% · 3 wks [Work]", "Pending upgrade [Draft]", "Promotion ready [Request]", "No job, 2 searches left [Search]". An empty state celebrates ("All caught up, advance when ready").
   Built as the pure `buildWeeklyAgenda(state)` (`src/gameEngine/weeklyAgenda.ts`). Rank: warnings (burnout or debt streak, no action), urgent deadlines (1 wk or less), rewards to claim, pending upgrade, promotion ready, later deadlines by fewest weeks left, job search. Completed work shows [Claim]. Work and Crunch show disabled with the Energy cost when Energy is short; [Focus] is the Job Task or Final Project Focus button. With no job and no searches left the row offers [Browse] to the Jobs tab. The agenda is empty when no run is active.
2. **Goal card** with next-milestone text and pace estimate.
3. **Weekly outlook** (cash flow + Focus net) with the forecast.
4. Consumables strip + Decompress.

## Jobs [live]

- Current job card: tenure, strikes as 3 pips, promotion readiness as a checklist with progress rings, contract countdown for Intern/Trainee.
- Offer cards: compact by default (title, company, salary, Hire Chance ring, remote tag), expandable for requirements. **Comparison chips** against the current job (`+$120/wk` `+6🧠 stress`).
- Apply flow: the button turns into a short "sending…" state, then the hire roll resolves with a dial animation landing on hired/rejected (reward tier 1–3). A rejection names the biggest gap with a link to a course that closes it.
- Filters collapse into one "Filter & sort" sheet on mobile.

## Courses

- **Track view:** each tech is a row of tier nodes (locked · available · in progress · done), grouped by family (Languages, Frameworks, Specializations), with Free/Paid as a toggle on each node instead of two separate catalogues.
- **Recommended** badges on courses that close the biggest gap for the next promotion or the Career Goal.
- Final Project card: same Work / Focus / Crunch controls as Job Tasks, deadline ring, reward preview chips.

## Shop [live]

- Category tabs with icons. An "Owned" filter. A summary bar: total upkeep/week and items owned.
- Item card: art, tier pips, stat chips. **Purchase preview** in the confirm modal: stat bars before → after, weekly net cash before → after, and "replaces Studio Apartment" for Lifestyle items.
- Sell: shows the refund and the stats lost. The "Undo" notification is available for 5 s.

## Profile [live]

- Identity header (name, Background, goal, week, level ring).
- **Skills visualization:** core stats as big numbers; specializations, languages and frameworks as grouped bars with tier marks at 25/50/75/100 and "+N this run" deltas.
- Perk build: icons with stack counts and a one-line summary of totals ("+30⚡ max, +20% XP, 20% crit").
- Achievements entry (grid preview), Career History, run stats (tasks, courses, minigame grades).

## Settings [live]

Sections: **Game** (language, minigames on/off, extended minigame time, fast-advance hint), **Look** (theme gallery with unlock hints, reduce motion), **Sound & haptics** (master, SFX, haptics, tap assist for Deploy Mash), **Data** (export save as a JSON file, import with validation through `persistence.ts`, reset run, clear all with a typed confirmation), **Help** (replay tutorial, storage warning text, version).

## Onboarding [live]

Goal: a first-time player accepts a job, works a task, advances a week and understands Focus within ~3 minutes, with no wall of text.

- **Coach marks:** state-driven, one at a time, pointing at the real UI with a spotlight cutout and one sentence of copy. Sequence: welcome + goal → search jobs → apply (explain Hire Chance) → work a task (sessions, Energy) → advance week (recap) → Focus & Decompress (first time Focus < 60) → first level-up → first Random Event → courses. Each step completes on the player *doing* the action, not on reading.
- **Contextual hints** after the sequence, fired once per trigger: first Burnout warning, first debt, first missed deadline, first promotion readiness, first Focused Session.

**As built (#48):** the pure 
extOnboardingStep(state, onboarding) (src/gameEngine/onboarding.ts) picks what to show; CoachMarkLayer only places it. Progress lives in the v2 onboarding slot (completedSteps, dismissedHints, skipped), no version bump.
- **Core steps** (welcome, search, apply, work a task, advance week) are strictly ordered. Each completes when the state shows the action done, except *welcome*, which takes a button. A run already underway skips *welcome*.
- **Conditional steps** wait for a trigger and never block the others: Focus < 60 (Decompress), a pending upgrade (level-up), an event already seen (Random Event, explained after it is resolved), and Courses.
- **Hints** fire once each after the core steps, ahead of the conditional steps: Burnout warning, debt, a missed deadline, promotion ready (evaluatePromotionReadiness, no cooldown), first Focused Session round.
- **Never blocks:** the cutout ignores the pointer, and the layer hides behind every blocking modal (Random Event, recap warning, Scorecard, Conversion Offer, Perk Draft) and while the week sequence plays. It re-measures on resize, scroll and every 400 ms (route changes).
- **Settings:** *Skip tutorial* and *Replay tutorial*. Every coach mark also has a *Skip tour* link.
- Copy is in 	utorial.json (en + es).
- Skip-all and Replay (Settings). Progress lives in meta state (`onboarding`, schema v2), so it is per-device, not per-run.
- Copy goes in `locales/*/tutorial.json` (the file exists but is unused).

## Accessibility

- Modals: focus trap, initial focus, Escape closes non-blocking modals, return focus to the trigger.
- All icon-only buttons have `aria-label`. Live regions as specified in [`05`](05-feedback-and-juice.md#notifications-toast-redesign).
- Tap targets ≥ 44 px. Text contrast AA in all themes (there is an existing contrast test; extend it to new tokens).
- Reduce motion respected everywhere. Minigames offer extended time.
- Never rely on colour alone: stat deltas carry a sign and an icon.

## i18n

`en` and `es` parity is a launch requirement.

- Move hardcoded English to locale keys: Job Task names (`taskGeneration.ts`), Final Project titles and descriptions (`finalProjectGeneration.ts`, ~150 strings), job template titles/descriptions (`data/jobs.ts`). Company names are proper nouns and stay as they are.
- Add a **locale parity test**: every key in `en/*.json` exists in `es/*.json` and vice versa, with matching interpolation variables.
- Remove unused locale namespaces once their features are built or dropped (`achievements.json` and `tutorial.json` get used by this plan).
