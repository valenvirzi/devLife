# 06 · UX & screens

Shell: sticky Header (name, level/XP, cash, week, Energy and Focus bars), routed page, bottom NavBar with the Advance Week FAB. Global modals: Week recap, Random Event, Perk Draft, Conversion Offer, Scorecard. Routes: `/` Dashboard, `/job`, `/courses`, `/shop`, `/player` Profile, `/settings`.

Every screen redesign uses the shared surface primitives (`.ui-card`, `.ui-surface`, `.ui-button-*`; ADR-0004) and is checked in all 10 themes at 375 px and 1280 px.

## Header & navigation [change]

- **Compact on scroll:** after 48 px of scroll the header collapses to one row (cash · week · mini Energy/Focus bars · level ring). Today it eats ~40% of a phone screen.
- **Forecast** markers on the vitals bars ([`01`](01-core-loop.md#the-week-live--change)).
- **Pending upgrade badge:** keep it, but swap the infinite `animate-pulse` for a periodic shimmer, so it is less noisy.
- **Storage warning:** the pulsing "click here" warning icon moves into onboarding and Settings (shown once at setup).
- **NavBar:** an animated active indicator (sliding pill) that uses theme tokens instead of reading `THEMES[theme].colors` inline. FAB states: idle · has-unspent-energy badge · disabled (with the reason in a tooltip/aria) · advancing (spin).
- **Settings gear** keeps the tester shortcut until the owner removes it (pre-launch checklist).

## Dashboard [change]

Today: goal card, weekly outlook, consumables strip, course and job summaries.

Redesign: **"This Week" agenda first.**

1. **Agenda card:** ordered list of what needs attention, each with an inline action: "Task *Patch Security Flaw* due in 1 wk · 2 sessions left [Work]", "Final Project 40% · 3 wks [Work]", "Pending upgrade [Draft]", "Promotion ready [Request]", "No job, 2 searches left [Search]". An empty state celebrates ("All caught up, advance when ready").
2. **Goal card** with next-milestone text and pace estimate.
3. **Weekly outlook** (cash flow + Focus net) with the forecast.
4. Consumables strip + Decompress.

## Jobs

- Current job card: tenure, strikes as 3 pips, promotion readiness as a checklist with progress rings, contract countdown for Intern/Trainee.
- Offer cards: compact by default (title, company, salary, Hire Chance ring, remote tag), expandable for requirements. **Comparison chips** against the current job (`+$120/wk` `+6🧠 stress`).
- Apply flow: the button turns into a short "sending…" state, then the hire roll resolves with a dial animation landing on hired/rejected (reward tier 1–3). A rejection names the biggest gap with a link to a course that closes it.
- Filters collapse into one "Filter & sort" sheet on mobile.

## Courses

- **Track view:** each tech is a row of tier nodes (locked · available · in progress · done), grouped by family (Languages, Frameworks, Specializations), with Free/Paid as a toggle on each node instead of two separate catalogues.
- **Recommended** badges on courses that close the biggest gap for the next promotion or the Career Goal.
- Final Project card: same Work / Focus / Crunch controls as Job Tasks, deadline ring, reward preview chips.

## Shop

- Category tabs with icons. An "Owned" filter. A summary bar: total upkeep/week and items owned.
- Item card: art, tier pips, stat chips. **Purchase preview** in the confirm modal: stat bars before → after, weekly net cash before → after, and "replaces Studio Apartment" for Lifestyle items.
- Sell: shows the refund and the stats lost. The "Undo" notification is available for 5 s.

## Profile

- Identity header (name, Background, goal, week, level ring).
- **Skills visualization:** core stats as big numbers; specializations, languages and frameworks as grouped bars with tier marks at 25/50/75/100 and "+N this run" deltas.
- Perk build: icons with stack counts and a one-line summary of totals ("+30⚡ max, +20% XP, 20% crit").
- Achievements entry (grid preview), Career History, run stats (tasks, courses, minigame grades).

## Settings

Sections: **Game** (language, minigames on/off, extended minigame time, fast-advance hint), **Look** (theme gallery with unlock hints, reduce motion), **Sound & haptics** (master, SFX, haptics, tap assist for Deploy Mash), **Data** (export save as a JSON file, import with validation through `persistence.ts`, reset run, clear all with a typed confirmation), **Help** (replay tutorial, storage warning text, version).

## Onboarding [new]

Goal: a first-time player accepts a job, works a task, advances a week and understands Focus within ~3 minutes, with no wall of text.

- **Coach marks:** state-driven, one at a time, pointing at the real UI with a spotlight cutout and one sentence of copy. Sequence: welcome + goal → search jobs → apply (explain Hire Chance) → work a task (sessions, Energy) → advance week (recap) → Focus & Decompress (first time Focus < 60) → first level-up → first Random Event → courses. Each step completes on the player *doing* the action, not on reading.
- **Contextual hints** after the sequence, fired once per trigger: first Burnout warning, first debt, first missed deadline, first promotion readiness, first Focused Session.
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
