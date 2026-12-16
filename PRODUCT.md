# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary players are software developers and CS students playing in short phone breaks, looking for a relatable developer career fantasy paired with tight roguelite resource decisions.

## Product Purpose

DevLife is a developer career roguelite simulation game. Players start at age 18 with $250 and base stats, manage weekly **Energy**, **Focus**, skills, and finances, take on **Job Tasks** and **Courses**, draft **Perks**, play optional **Focused Session** minigames, and work toward a chosen **Career Goal** before the 520-**Week** **Career Horizon**. A completed **Career Run** ends in a graded **Career Scorecard** and unlocks cross-run meta-progression (**Achievements**, **Unlockable Themes**, **Backgrounds**, **Challenge Modifiers**).

## Positioning

A tight roguelite week-budget simulation (1–3 meaningful decisions per 10–30 second **Week**, **Perk Drafts**, fair telegraphed **Burnout** and **Bankruptcy** pressure, and optional 10–20 second **Focused Session** skill minigames) grounded in an authentic developer career arc from scrappy internship to senior/lead roles.

## Operating Context

- **Mobile-first, snackable:** Designed to play one-handed on a phone in short sessions (10–30 seconds per **Week**), while also supporting desktop viewports.
- **Web PWA:** Built as a React + Vite Progressive Web App (`vite-plugin-pwa`) with client-side versioned persistence (`zustand`).
- **Localization:** Bilingual English and Spanish (`i18next` / `react-i18next`).
- **Sensory feedback:** SFX and haptics are in scope for v1.0; no background music in v1.0.

## Capabilities and Constraints

- **Source of truth:** `docs/gdd/README.md` is the design source of truth; implementation changes that alter design decisions must update the GDD in the same PR.
- **Canonical terminology:** `GLOSSARY.md` defines required domain terms (e.g., **Week**, **Energy**, **Focus**, **Decompress**, **Work Session**, **Crunch**, **Focused Session**, **Minigame**, **Focus Streak**, **Career Run**, **Career Goal**, **Career Horizon**, **Career Scorecard**, **Burnout**, **Bankruptcy**, **Job Offer**, **Job Task**, **Conversion Offer**, **Course**, **Final Project**, **Perk**, **Perk Draft**, **Passive Item**, **Lifestyle Item**, **Consumable**, **Weekly Upkeep**, **Random Event**, **Achievement**, **Unlockable Theme**, **Background**, **Challenge Modifier**, **Run Log**). Avoid deprecated synonyms listed in `GLOSSARY.md`.
- **Optional minigames:** Plain **Work Sessions** must always remain playable; **Focused Sessions** (Bug Squash, Word Rain / tap-based Word Catch on phones, Spot the Bug, Commit Match, Keyword Guess, Deploy Mash) are strictly optional.
- **Balance targets:** Governed by the headless balance simulator (`npm run sim`) and contract tests (`src/sim/sim.contract.test.ts`); typical winning run is 150–250 **Weeks** with 10–25% competent failure rate.
- **Tester shortcut:** The 4-tap settings gear shortcut to unlock all themes stays until the owner decides to remove it before launch.
- **Open / undecided:**
  - Additional post-launch minigame concepts (owner to provide; framework must keep adding one cheap).
  - Soft-skill minigames for job interviews, promotion reviews, and calm **Decompress** (owner to pick from `docs/gdd/03-minigames.md`).

## Brand Commitments

- **Name:** DevLife.
- **Unlockable Themes:** Cross-run visual themes unlocked via **Achievements** are a core product feature.
- **Shop art:** Custom item illustrations in `public/*.png` are owner-generated; do not fabricate or replace them without owner input.

## Evidence on Hand

- Game Design Document: `docs/gdd/README.md` and `docs/gdd/01-core-loop.md` through `08-roadmap.md`
- Domain Glossary: `GLOSSARY.md`
- Architecture Decision Records: `docs/adr/`
- Headless balance simulator and contract tests: `src/sim/`
- Existing app routes: `src/routes/` (`index.tsx`, `job.tsx`, `courses.tsx`, `shop.tsx`, `player.tsx`, `settings.tsx`)
- Shop item artwork and PWA icons: `public/`
- No external testimonials, press, or user metrics on hand (do not fabricate).

## Product Principles

1. **Every week is a decision.** Each **Week** asks for 1–3 meaningful choices in 10–30 seconds; busywork is a bug.
2. **Feel every number.** Every gain or loss is seen, heard, and felt immediately where it happens.
3. **Runs tell stories.** **Random Events**, **Perks**, **Backgrounds**, and the job market differentiate runs; the **Career Scorecard** and **Run Log** retell them.
4. **Fair pressure.** **Burnout** and **Bankruptcy** are always telegraphed at least one **Week** ahead with a viable way out.
5. **Mobile-first, snackable.** One-handed phone play in short sessions first, desktop second.
