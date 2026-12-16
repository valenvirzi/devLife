# DevLife - Complete Project Roadmap

> [!IMPORTANT]
> **Archived / Historical Reference:** Active task, spec, and backlog tracking has moved to **GitHub Issues** (`https://github.com/valenvirzi/devLife/issues`). Do not add or track new work in this file — use GitHub Issues (via `gh` CLI; see `docs/agents/issue-tracker.md`).

> **Target Timeline:** ~20 days  
> **Last Updated:** February 19, 2026  
> **Status:** Archived (superseded by GitHub Issues)

---

## Table of Contents

1. [Quick TODO List (By Difficulty)](#quick-todo-list-by-difficulty)
2. [Project Overview](#project-overview)
3. [Phase 1: Core Infrastructure](#phase-1-core-infrastructure-days-1-3)
4. [Phase 2: Core Game Loop](#phase-2-core-game-loop-days-3-5)
5. [Phase 3: Job System](#phase-3-job-system-complete-days-5-7)
6. [Phase 4: Learning System](#phase-4-learning-system-days-7-9)
7. [Phase 5: Economy & Items](#phase-5-economy--items-days-9-11)
8. [Phase 6: Relationships & Network](#phase-6-relationships--network-days-11-13)
9. [Phase 7: Events System](#phase-7-events-system-days-13-15)
10. [Phase 8: Achievements](#phase-8-achievements-days-15-17)
11. [Phase 9: Settings & Themes](#phase-9-settings--themes-days-17-18)
12. [Phase 10: Sound & Final Polish](#phase-10-sound--final-polish-days-18-20)
13. [Future Considerations](#future-considerations-post-launch)
14. [Reference: All Pages](#reference-all-pages)
15. [Reference: All Interfaces](#reference-all-interfaces)

---

## Quick TODO List (By Difficulty)

### 🟢 Easy (Quick Wins - Few Hours Each)

| Task                                                 | Location                    | Description                                                 |
| ---------------------------------------------------- | --------------------------- | ----------------------------------------------------------- |
| ~~Add confirmation before replacing current course~~ | ~~`useGameStore.ts:309`~~   | ✅ Done — confirm() dialog in `enrollInCourse` / `dropCurrentCourse`  |
| Wire `CourseFinalProject.tsx` buttons to store       | `CourseFinalProject.tsx:20` | Connect `handleWorkOnFinalProject` and `handleClaimRewards` |
| Deduct money when starting paid course               | `CourseCard.tsx:14`         | Check player money and deduct cost when cost > 0            |
| ~~Translate CourseCard text with i18n~~              | ~~`CourseCard.tsx:20,84`~~  | ✅ Done — `useTranslation` used throughout CourseCard       |
| Choose better colors for each Theme                  | `index.css:3`               | Refine theme color palettes                                 |
| Apply correct Tailwind classes to elements           | `index.css:4`               | Ensure theme variables used consistently                    |
| Simplify playerStatsFunctions                        | `playerStatsFunctions.ts:9` | Combine two functions into one parameterized function       |
| Move generation helpers to module                    | `data/jobs.ts:38`           | Extract helpers for cleaner code                            |
| Add UI error notifications                           | `useGameStore.ts:70`        | Store throws errors but UI doesn't show them to user        |

### 🟡 Medium (Half-Day to Full Day Each)

| Task                                                | Location                        | Description                                                             |
| --------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| Finish advanceWeek function                         | `useGameStore.ts:152`           | Complete course progress, events, game over checks                      |
| ~~Expire random job offers weekly~~                 | ~~`useGameStore.ts:153`~~       | ✅ Done — `expireJobOffers` called in `advanceWeek`                     |
| ~~Bookmarked jobs expiration feature~~              | ~~`useGameStore.ts:68`~~        | ✅ Done — bookmarked jobs expire with `jobExpirationReductionFactor`    |
| Complete `claimCompletedCourseRewards` logic        | `useGameStore.ts:388`           | Apply skill/stat/money rewards to player on course completion           |
| Weekly automatic course progress in advanceWeek     | `useGameStore.ts:152`           | Advance `currentCourseProgress` based on `learningSkills` each week     |
| Ensure new job offers are unique                    | `useGameStore.ts:202`           | Check against existing availableJobs before adding                      |
| Add minigame bonus progress to tasks                | `useGameStore.ts:246`           | Create minigame results affecting progress                              |
| Add randomness to job required skills               | `jobsGeneration.ts:13`          | Vary job requirements for more variety                                  |
| Review and optimize jobsGeneration code             | `jobsGeneration.ts:11`          | Performance audit and refactoring                                       |
| Player upgrades affect job generation               | `jobsGeneration.ts:104,106,117` | Items/perks modify remote chance, min/max salary                        |
| Complete item templates                             | `itemsGeneration.ts:17`         | Flesh out all item definitions                                          |
| ~~Implement work on final project logic~~           | ~~`CourseFinalProject.tsx:26`~~ | ✅ Done in store — `addProgressToCurrentCourseFinalProject` implemented |
| Implement claim course rewards logic                | `CourseFinalProject.tsx:30`     | Wire button + apply skills/stats/money in `claimCompletedCourseRewards` |
| Change job application to "Submit Application" flow | `JobOfferCard.tsx:50`           | Add acceptance/rejection chance based on stats                          |
| Add minigame bonus progress to tasks                | `taskGeneration.ts:62`          | Create minigame system for extra progress                               |

### 🔴 Hard (Multiple Days Each)

| Task                            | Location                                | Description                                   |
| ------------------------------- | --------------------------------------- | --------------------------------------------- |
| Implement Projects system       | `interfaces/Game.ts:19`                 | Full project feature (personal/side projects) |
| Implement Items system          | `interfaces/Game.ts:21`, `Player.ts:42` | Equipment, consumables, stat bonuses          |
| Implement Relationships system  | `interfaces/Game.ts:23`, `Player.ts:45` | Contacts, friends, networking                 |
| Implement Settings system       | `interfaces/Game.ts:25`                 | Full settings interface and persistence       |
| Implement Investment simulation | `interfaces/Game.ts:36`                 | Stock market / passive income                 |
| Create Events System            | Phase 7                                 | Random events, choices, consequences          |
| Create Achievements System      | Phase 8                                 | Tracking, rewards, unlocks                    |
| Create Tutorial System          | Phase 2.3                               | Onboarding flow for new players               |

---

## Project Overview

**DevLife** is a career simulation game where players start as an 18-year-old aspiring programmer and progress through a dynamic tech career. The game is designed for:

- **Platform:** Browser (Mobile-first, Desktop-compatible)
- **Session Length:** 5-15 minute bursts
- **Core Loop:** Manage stats → Work on tasks → Learn skills → Progress career → Repeat weekly
- **Win Condition:** Build a successful career with high stats and good job
- **Lose Condition:** Mental health reaches zero

---

## Phase 1: Core Infrastructure (Days 1-3)

### 1.1 Navigation & Layout System

- [x] **Create bottom navigation bar component**
  - Fixed position at bottom of screen
  - Mobile-friendly touch targets (min 44px)
  - Icons + labels for each main section
  - Center button for "Advance Week" action (prominent, different style)
- [x] **Define navigation items:**
  - 🏠 Home (Dashboard)
  - 💼 Jobs
  - 📚 Courses
  - ⏭️ **ADVANCE WEEK** (center, primary action button)
  - 🛒 Shop
  - 👤 Profile

- [x] **Create responsive layout wrapper**
- [x] **Update `__root.tsx` layout**

### 1.2 State Management Enhancement

- [x] **Add Zustand persist middleware**
- [x] **Add localStorage warning system**
- [x] **Create game state reset function**
- [x] **Expand GameState interface**

### 1.3 Internationalization (i18n) Setup

- [x] **Install and configure i18next**
- [x] **Create translation file structure** (en/, es/)
- [x] **Create i18n configuration file**
- [x] **Wrap app with I18nextProvider**
- [x] **Create useTranslation hook usage pattern**

### 1.4 Theme System Foundation

- [x] **Define theme interface**
- [x] **Create default themes:** dark and light
- [x] **Create unlockable themes:** brogrammer, monokai, solarized, dracula, nord
- [x] **Implement theme context/provider** (ThemeProvider.tsx)
- [x] **Create CSS variables system for theme switching**
- [x] **Update Tailwind config for theme support**
- [ ] Choose better colors for each theme _(TODO: index.css:3)_

---

## Phase 2: Core Game Loop (Days 3-5)

### 2.1 Week Advancement System

- [x] **Create `advanceWeek` function with basic logic:**
  - Increment week counter
  - Age player by 1 week
  - Apply weekly stat changes (energy recovery, focus drain)
  - Deduct weekly expenses
  - Process active job (salary)
  - [x] Expire job offers (`expireJobOffers` — both bookmarked and non-bookmarked)
- [ ] **Finish advanceWeek function** _(TODO: useGameStore.ts:152)_
  - Weekly automatic course progress (advance `currentCourseProgress` per `learningSkills`)
  - Check task deadlines
  - Roll for random events
  - Check for game over conditions
  - Check achievement progress

- [ ] **Create week summary modal/panel**
- [x] **Implement weekly expenses system** (basic)

### 2.2 Game Over System

- [ ] **Create game over detection** (mental health ≤ 0)
- [ ] **Create Game Over screen**
- [ ] **Create game statistics tracking**

### 2.3 Tutorial System

- [ ] **Create tutorial state management**
- [ ] **Design tutorial flow**
- [ ] **Create tutorial UI components**
- [ ] **Create tutorial trigger on first game load**

### 2.4 Core Stats Display Enhancement

- [x] **Update MainStatsSection component** (basic)
- [ ] **Show projected values for next week**
- [ ] **Add tooltips explaining each stat**
- [ ] **Show breakdown of modifiers**

---

## Phase 3: Job System Complete (Days 5-7)

### 3.1 Job Application Flow

- [x] **Create basic job application process** (instant apply)
- [ ] **Create proper application flow with acceptance chance** _(TODO: JobOfferCard.tsx:50)_
- [ ] **Create salary negotiation system**
- [ ] **Create application result modal**

### 3.2 Current Job Page

- [x] **Create `/job` route**
- [ ] **Job tenure display**
- [ ] **Promotion requirements/progress**
- [ ] **Quit job button (with confirmation)**
- [ ] **Create promotion request system**

### 3.3 Job Search Page Enhancement

- [x] **Job search UI with filtering/sorting**
- [x] **Bookmark/favorite jobs feature**
- [x] **Job search attempts system**
- [x] **Job filtering options**
- [x] **Bookmarked jobs expiration** — implemented in `expireJobOffers` with `jobExpirationReductionFactor`
- [ ] **Show match percentage with player skills**
- [ ] **Ensure unique job offers** _(TODO: useGameStore.ts:202)_
- [ ] **Add randomness to job requirements** _(TODO: jobsGeneration.ts:13)_

### 3.4 Task System Enhancement

- [x] **Basic task system**
- [ ] **Create task minigame system** _(TODO: taskGeneration.ts:62)_
- [ ] **Implement at least 2 basic minigames for MVP**
- [ ] **Create task deadline system**

---

## Phase 4: Learning System (Days 7-9)

### 4.1 Courses Page

- [x] **Create `/courses` route**
- [x] **Create course card component**
- [x] **Create course section component**
- [ ] **Filter by difficulty**
- [ ] **Filter by price (Free vs Paid)**
- [ ] **Create course detail modal**

### 4.2 Course Enrollment & Progress

- [x] **Create course enrollment logic** (basic)
- [ ] **Deduct money for paid courses** _(TODO: CourseCard.tsx:14)_
- [x] **Add confirmation before replacing current course** — confirm() dialog in `enrollInCourse` / `dropCurrentCourse`
- [x] **Translate CourseCard text** — `useTranslation` used throughout
- [ ] **Weekly automatic progress based on learningSkills** _(TODO: useGameStore.ts:152)_

### 4.3 Final Project System

- [x] **Create final project interface**
- [x] **Create final project generation function**
- [x] **Create final project UI component**
- [x] **Implement work on project store logic** — `addProgressToCurrentCourseFinalProject` fully implemented
- [ ] **Wire work on project button in component** _(TODO: CourseFinalProject.tsx:20)_
- [ ] **Implement claim course rewards** — store function exists but doesn't yet apply skill/stat rewards _(TODO: useGameStore.ts:399)_
- [ ] **Wire claim rewards button in component** _(TODO: CourseFinalProject.tsx:24)_

### 4.4 Course Data Expansion

- [x] **Course generation for languages, frameworks, specializations**
- [x] **Free courses generation**
- [ ] **Balance difficulty scaling**
- [ ] **Balance skill impact values**

---

## Phase 5: Economy & Items (Days 9-11)

### 5.1 Shop Page

- [x] **Create `/shop` route** (basic placeholder)
- [ ] **Browse items by category**
- [ ] **Show owned items**
- [ ] **Purchase functionality**

### 5.2 Equipment Items (Permanent)

- [ ] **Complete item templates** _(TODO: itemsGeneration.ts:17)_
- [ ] **Create item purchase logic**
- [ ] **Create item stat application system**

### 5.3 Consumable Items

- [ ] **Create consumable item interface**
- [ ] **Create consumable items**
- [ ] **Create consumable inventory system**

### 5.4 Housing System

- [ ] **Create housing interface**
- [ ] **Create housing options**
- [ ] **Create housing purchase/rent logic**

### 5.5 Weekly Expense System

- [x] **Basic expense calculation**
- [ ] **Add expense display to UI**
- [ ] **Handle insufficient funds scenario**

---

## Phase 6: Relationships & Network (Days 11-13)

### 6.1 Contact/Relationship System

- [ ] **Create contact interface** _(TODO: Player.ts:45, Game.ts:23)_
- [ ] **Create relationship mechanics**

### 6.2 Network Page

- [ ] **Create `/network` route**
- [ ] **Create contact card component**
- [ ] **Create contact detail view**

### 6.3 Referral System

- [ ] **Create referral mechanics**
- [ ] **Referral benefits**
- [ ] **Create referral UI**

---

## Phase 7: Events System (Days 13-15)

### 7.1 Event System Foundation

- [ ] **Create event interface**
- [ ] **Create event trigger system**

### 7.2 Event Categories

- [ ] **Create work-related events**
- [ ] **Create personal events**
- [ ] **Create networking events**
- [ ] **Create job opportunity events**

### 7.3 Event UI

- [ ] **Create event modal component**
- [ ] **Create event notification system**
- [ ] **Create event history/log**

---

## Phase 8: Achievements (Days 15-17)

### 8.1 Achievement System

- [ ] **Create achievement interface**
- [x] **Achievement tracking in state** (achievementsUnlockedIds exists)

### 8.2 Achievement Categories

- [ ] **Career, Wealth, Skills, Tasks, Learning, Social, Survival, Secret Achievements**

### 8.3 Achievement UI

- [ ] **Create `/achievements` route**
- [ ] **Create achievement card component**
- [ ] **Create achievement unlock notification**

### 8.4 Achievement Rewards

- [ ] **Theme unlocks**
- [ ] **Minigame unlocks**
- [ ] **Item unlocks**

---

## Phase 9: Settings & Themes (Days 17-18)

### 9.1 Settings Page

- [x] **Create `/settings` route**
- [x] **Language selector**
- [x] **Theme selector**
- [x] **Reset game button**
- [ ] **Audio settings** (volume sliders)
- [ ] **Accessibility settings**
- [ ] **Export/Import save data**

### 9.2 Settings State & Persistence

- [x] **Settings in Zustand with persistence**
- [x] **Language, theme, volumes stored**

### 9.3 Theme Implementation

- [x] **Create theme CSS variables**
- [x] **Implement theme switching**
- [ ] **Create theme preview component**
- [ ] **Choose better colors** _(TODO: index.css:3)_

---

## Phase 10: Sound & Final Polish (Days 18-20)

### 10.1 Sound System

- [ ] **Create sound manager**
- [ ] **Sound effects**
- [ ] **Background music**

### 10.2 Haptic & Visual Feedback

- [ ] **Haptic feedback (mobile)**
- [ ] **Screen shake**

### 10.3 Final Polish

- [ ] **Cross-browser testing**
- [ ] **Responsive design verification**
- [ ] **Performance optimization**
- [ ] **Accessibility audit**
- [ ] **Bug fixing pass**

---

## Future Considerations (Post-Launch)

- [ ] **Stock Market / Investments** _(TODO: Game.ts:36)_
- [ ] **Freelancing System**
- [ ] **Personal Projects** _(TODO: Game.ts:19)_
- [ ] **Certifications**
- [ ] **Mentorship**
- [ ] **Company Starting**

---

## Reference: All Pages

| Route           | Name         | Status         | Priority |
| --------------- | ------------ | -------------- | -------- |
| `/`             | Dashboard    | ✅ Done        | Core     |
| `/job`          | Job/Search   | ✅ Done        | Core     |
| `/courses`      | Courses      | ✅ Done        | Core     |
| `/shop`         | Shop         | 🟡 Basic       | Core     |
| `/player`       | Profile      | ✅ Done        | Core     |
| `/settings`     | Settings     | ✅ Done        | Core     |
| `/network`      | Network      | ❌ Not Started | Medium   |
| `/achievements` | Achievements | ❌ Not Started | Medium   |

---

## Reference: All Interfaces

| Interface      | Status         | Notes                           |
| -------------- | -------------- | ------------------------------- |
| GameState      | ✅ Done        | Main state container            |
| Player         | ✅ Done        | Items/Relationships marked TODO |
| Job            | ✅ Done        |                                 |
| JobTemplate    | ✅ Done        |                                 |
| Task           | ✅ Done        |                                 |
| Course         | ✅ Done        |                                 |
| FinalProject   | ✅ Done        |                                 |
| Item           | 🟡 Basic       | Needs completion                |
| Theme          | ✅ Done        |                                 |
| Contact        | ❌ Not Started |                                 |
| GameEvent      | ❌ Not Started |                                 |
| Achievement    | ❌ Not Started |                                 |
| Housing        | ❌ Not Started |                                 |
| ConsumableItem | ❌ Not Started |                                 |

---

## Changelog

| Date       | Changes                                                                                                                                                                                                                                                                       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-01-15 | Initial roadmap created                                                                                                                                                                                                                                                       |
| 2026-02-01 | Updated with completed items, added TODOs by difficulty                                                                                                                                                                                                                       |
| 2026-02-19 | Marked `expireJobOffers` (bookmarked + non-bookmarked) done; confirmation dialog done; `addProgressToCurrentCourseFinalProject` done in store; added new TODOs: wire component buttons, complete rewards logic, UI error notifications, weekly course progress in advanceWeek |

---

**Good luck with the development! 🚀**
