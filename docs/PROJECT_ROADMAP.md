# DevLife - Complete Project Roadmap

> **Target Timeline:** ~20 days  
> **Last Updated:** January 15, 2026  
> **Status:** Planning Complete - Ready for Development

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Phase 1: Core Infrastructure](#phase-1-core-infrastructure-days-1-3)
3. [Phase 2: Core Game Loop](#phase-2-core-game-loop-days-3-5)
4. [Phase 3: Job System](#phase-3-job-system-complete-days-5-7)
5. [Phase 4: Learning System](#phase-4-learning-system-days-7-9)
6. [Phase 5: Economy & Items](#phase-5-economy--items-days-9-11)
7. [Phase 6: Relationships & Network](#phase-6-relationships--network-days-11-13)
8. [Phase 7: Events System](#phase-7-events-system-days-13-15)
9. [Phase 8: Achievements](#phase-8-achievements-days-15-17)
10. [Phase 9: Settings & Themes](#phase-9-settings--themes-days-17-18)
11. [Phase 10: Sound & Final Polish](#phase-10-sound--final-polish-days-18-20)
12. [Future Considerations](#future-considerations-post-launch)
13. [Reference: All Pages](#reference-all-pages)
14. [Reference: All Interfaces](#reference-all-interfaces)
15. [Reference: Random Events List](#reference-random-events-list)
16. [Reference: Achievements List](#reference-achievements-list)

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

- [ ] **Create bottom navigation bar component**
  - Fixed position at bottom of screen
  - Mobile-friendly touch targets (min 44px)
  - Icons + labels for each main section
  - Center button for "Advance Week" action (prominent, different style)
- [ ] **Define navigation items:**
  - 🏠 Home (Dashboard)
  - 💼 Jobs
  - 📚 Courses
  - ⏭️ **ADVANCE WEEK** (center, primary action button)
  - 🛒 Shop
  - 👤 Profile

- [ ] **Create responsive layout wrapper**
  - Mobile: Bottom nav visible, content scrollable above
  - Desktop: Consider side nav or top nav alternative
  - Safe area insets for mobile browsers

- [ ] **Update `__root.tsx` layout**
  - Remove or relocate current Header component
  - Integrate new navigation system
  - Add page transition animations (optional)

### 1.2 State Management Enhancement

- [ ] **Add Zustand persist middleware**
  - Configure localStorage persistence
  - Add migration strategy for state shape changes
  - Handle hydration properly (avoid flash of default state)

- [ ] **Add localStorage warning system**
  - Create banner/modal warning about not clearing browser data
  - Show on first game load
  - Option to dismiss permanently (stored in state)

- [ ] **Create game state reset function**
  - For new game / game over scenarios
  - Confirm dialog before reset

- [ ] **Expand GameState interface:**

  ```typescript
  interface GameState {
    // Existing...

    // New additions
    isFirstTime: boolean; // Tutorial trigger
    hasSeenStorageWarning: boolean; // Don't show again
    gameOverReason: string | null; // null = game active

    // Housing
    currentHousing: Housing | null;

    // Relationships
    contacts: Contact[];

    // Events
    activeEvents: GameEvent[];
    eventHistory: string[]; // Event IDs for tracking

    // Achievements
    unlockedAchievements: string[];
    achievementProgress: Record<string, number>;

    // Themes
    currentTheme: ThemeId;
    unlockedThemes: ThemeId[];

    // Settings
    settings: GameSettings;
  }
  ```

### 1.3 Internationalization (i18n) Setup

- [ ] **Install and configure i18next**

  ```bash
  npm install i18next react-i18next i18next-browser-languagedetector
  ```

- [ ] **Create translation file structure:**

  ```
  src/
    locales/
      en/
        common.json
        jobs.json
        courses.json
        events.json
        achievements.json
        tutorial.json
      es/
        common.json
        jobs.json
        courses.json
        events.json
        achievements.json
        tutorial.json
  ```

- [ ] **Create i18n configuration file**
- [ ] **Wrap app with I18nextProvider**
- [ ] **Create useTranslation hook usage pattern**

### 1.4 Theme System Foundation

- [ ] **Define theme interface:**

  ```typescript
  interface Theme {
    id: ThemeId;
    name: string;
    colors: {
      primary: string;
      secondary: string;
      background: string;
      surface: string;
      text: string;
      textMuted: string;
      accent: string;
      success: string;
      warning: string;
      error: string;
      // ... etc
    };
    isUnlockable: boolean;
    unlockRequirement?: string; // Achievement ID
  }
  ```

- [ ] **Create default themes:**
  - `dark` - Default dark theme (current)
  - `light` - Light mode alternative

- [ ] **Create unlockable themes:**
  - `brogrammer` - Neon/cyberpunk style
  - `monokai` - Classic code editor colors
  - `solarized` - Solarized color scheme
  - `dracula` - Dracula theme colors
  - `nord` - Nord color palette

- [ ] **Implement theme context/provider**
- [ ] **Create CSS variables system for theme switching**
- [ ] **Update Tailwind config for theme support**

---

## Phase 2: Core Game Loop (Days 3-5)

### 2.1 Week Advancement System

- [ ] **Create `advanceWeek` function with full logic:**

  ```typescript
  function advanceWeek() {
    // 1. Increment week counter
    // 2. Age player by 1 week
    // 3. Apply weekly stat changes:
    //    - Energy recovery
    //    - Mental recovery (minus job mental drain)
    //    - Course progress (if enrolled)
    // 4. Deduct weekly expenses
    // 5. Process active job (salary, tenure)
    // 6. Check task deadlines
    // 7. Roll for random events
    // 8. Check for game over conditions
    // 9. Check achievement progress
    // 10. Return summary of week's events
  }
  ```

- [ ] **Create week summary modal/panel**
  - Show what happened this week
  - Stat changes (+/- indicators)
  - Money earned/spent
  - Events that occurred
  - Achievements unlocked

- [ ] **Implement weekly expenses system**
  - Base living cost
  - Housing rent/mortgage
  - Course payments (if any)
  - Other subscriptions

### 2.2 Game Over System

- [ ] **Create game over detection**
  - Mental health ≤ 0 triggers game over
  - (Future: Debt/bankruptcy penalty system)

- [ ] **Create Game Over screen:**
  - Show final stats
  - Career summary (weeks played, highest position, etc.)
  - "Try Again" button → Reset game
  - Show tips for next playthrough

- [ ] **Create game statistics tracking:**
  ```typescript
  interface GameStats {
    totalWeeksPlayed: number;
    highestLevel: number;
    highestSalary: number;
    totalMoneyEarned: number;
    tasksCompleted: number;
    coursesCompleted: number;
    jobsHeld: number;
    highestPosition: string;
    // ... for game over summary
  }
  ```

### 2.3 Tutorial System

- [ ] **Create tutorial state management:**

  ```typescript
  interface TutorialState {
    isActive: boolean;
    currentStep: number;
    completedSteps: string[];
    skipped: boolean;
  }
  ```

- [ ] **Design tutorial flow (steps):**
  1. Welcome & game concept introduction
  2. Explain Energy stat & its importance
  3. Explain Mental Health stat & game over condition
  4. Explain the weekly cycle
  5. Show how to find and apply for jobs
  6. Explain tasks and how to complete them
  7. Introduce courses and skill development
  8. Show the shop and items
  9. Explain relationships and networking
  10. Final tips and "Good luck!"

- [ ] **Create tutorial UI components:**
  - Spotlight/highlight system for UI elements
  - Tooltip/popover with explanations
  - Progress indicator (step X of Y)
  - Skip button
  - Next/Previous navigation

- [ ] **Create tutorial trigger on first game load**

### 2.4 Core Stats Display Enhancement

- [ ] **Update MainStatsSection component**
  - Show projected values for next week
  - Add tooltips explaining each stat
  - Show breakdown of modifiers (job impact, housing bonus, etc.)

- [ ] **Create stat modifier breakdown component**
  - List all sources affecting a stat
  - Positive modifiers in green
  - Negative modifiers in red

---

## Phase 3: Job System Complete (Days 5-7)

### 3.1 Job Application Flow

- [ ] **Create job application process:**
  1. Player selects job to apply
  2. Show job requirements vs player stats
  3. Calculate base acceptance chance
  4. **Salary Negotiation Phase:**
     - Show offered salary
     - Option to negotiate (affected by softSkills)
     - Negotiation mini-game or simple roll system
  5. Submit application
  6. Show result (accepted/rejected)
  7. If accepted, set as current job

- [ ] **Create salary negotiation system:**

  ```typescript
  interface NegotiationResult {
    success: boolean;
    finalSalary: number;
    salaryIncrease: number; // Percentage above base
    relationshipImpact: number; // Affect future with company?
  }

  function negotiateSalary(
    player: Player,
    baseSalary: number,
    requestedIncrease: number, // 0-30% typically
  ): NegotiationResult;
  ```

- [ ] **Design negotiation mini-game (optional enhancement):**
  - Similar to FIFA contract negotiation
  - Back-and-forth offers
  - Company has hidden "max willing to pay"
  - Player softSkills affects success chance
  - Risk: Ask too much = offer withdrawn

- [ ] **Create application result modal**
  - Success: Show final salary, start date, job details
  - Failure: Show reason (if possible), encouragement

### 3.2 Current Job Page

- [ ] **Create `/job` route (current job details)**
  - Full job information display
  - Current task section (expanded from dashboard)
  - Job tenure display
  - Promotion requirements/progress
  - Quit job button (with confirmation)

- [ ] **Create promotion request system:**

  ```typescript
  interface PromotionRequirements {
    minTenureWeeks: number; // e.g., 26 weeks (6 months)
    minTasksCompleted: number; // e.g., 10 tasks
    minProgrammingSkill: number;
    requiredSpecializations: Record<string, number>;
    // ... other requirements
  }

  function canRequestPromotion(
    player: Player,
    job: Job,
  ): {
    eligible: boolean;
    unmetRequirements: string[];
    nextRole: JobTemplate | null;
  };
  ```

- [ ] **Create annual review system:**
  - Trigger after 52 weeks at company
  - Automatic promotion evaluation
  - Possible outcomes: Promotion, Raise, Nothing, Warning

- [ ] **Create quit job functionality**
  - Confirmation dialog
  - Clear current job and task
  - Set player as unemployed

### 3.3 Job Search Page Enhancement

- [ ] **Improve job search UI:**
  - Better filtering/sorting options
  - Show match percentage with player skills
  - Bookmark/favorite jobs feature
  - Job expiration system (jobs disappear after X weeks)

- [ ] **Create job search attempts system:**
  - Limited searches per week
  - Upgradeable through items/skills
  - Show remaining attempts

- [ ] **Add job filtering options:**
  - By seniority level
  - By specialization
  - By salary range
  - By remote/on-site
  - By company type

### 3.4 Task System Enhancement

- [ ] **Create task minigame system:**

  ```typescript
  interface TaskMinigame {
    id: string;
    name: string;
    description: string;
    difficulty: 1 | 2 | 3;
    bonusProgressRange: [number, number]; // min-max bonus
    isUnlocked: boolean;
    unlockRequirement?: string; // Achievement ID
  }
  ```

- [ ] **Design minigame concepts:**
  - **Code Typer:** Type code snippets quickly (accuracy + speed)
  - **Bug Hunter:** Find the bug in code snippet (pattern matching)
  - **Logic Puzzle:** Solve simple programming logic
  - **Memory Match:** Match programming concepts
  - **Refactor Race:** Simplify code within time limit

- [ ] **Create minigame selection UI**
  - Show available minigames
  - Show locked minigames (greyed out)
  - Difficulty indicator
  - Potential bonus range

- [ ] **Implement at least 2 basic minigames for MVP**

- [ ] **Create task deadline system**
  - Tasks have duration in weeks
  - Failing to complete = negative consequences
  - (Mental hit? Performance review impact?)

---

## Phase 4: Learning System (Days 7-9)

### 4.1 Courses Page

- [ ] **Create `/courses` route**
  - Browse available courses
  - Filter by category (Languages, Frameworks, Specializations)
  - Filter by difficulty
  - Filter by price (Free vs Paid)
  - Show skill requirements (if any)
  - Show current course progress (if enrolled)

- [ ] **Create course card component:**
  - Course title and category
  - Tech icon
  - Difficulty indicator (1-5 stars or levels)
  - Duration in weeks
  - Cost (or "Free" badge)
  - Skill impact preview
  - Enroll button

- [ ] **Create course detail modal/page:**
  - Full course description
  - Prerequisites
  - What you'll learn (skills gained)
  - Weekly mental/energy cost
  - Final project requirements
  - Reviews/ratings (flavor text)

### 4.2 Course Enrollment & Progress

- [ ] **Create course enrollment logic:**

  ```typescript
  function enrollInCourse(
    player: Player,
    course: Course,
  ): {
    success: boolean;
    reason?: string; // If failed: "Not enough money", "Already enrolled", etc.
  };
  ```

- [ ] **Create course progress system:**
  - Weekly automatic progress based on learningSkills
  - Energy cost per week while enrolled
  - Mental drain per week while enrolled
  - Can unenroll (lose progress? partial refund?)

- [ ] **Create course progress UI:**
  - Progress bar showing completion
  - Weeks remaining
  - Final project status (locked until progress complete)

### 4.3 Final Project System

- [ ] **Create final project interface:**

  ```typescript
  interface FinalProject {
    courseId: string;
    requiredProgress: number;
    currentProgress: number;
    energyCost: number;
    isAvailable: boolean; // Only after course progress complete
  }
  ```

- [ ] **Create final project UI:**
  - Similar to job tasks
  - Work on project button (costs energy)
  - Optional minigame for bonus progress
  - Complete project → Gain skills

- [ ] **Create course completion flow:**
  - Final project complete
  - Show skills gained
  - Add to completed courses
  - Update player skills
  - Possible achievement check

### 4.4 Course Data Expansion

- [ ] **Review and expand course generation**
  - Ensure all languages have courses
  - Ensure all frameworks have courses
  - Ensure all specializations have courses
  - Balance difficulty scaling
  - Balance skill impact values

---

## Phase 5: Economy & Items (Days 9-11)

### 5.1 Shop Page

- [ ] **Create `/shop` route**
  - Browse items by category
  - Show owned items
  - Purchase functionality
  - Item details

- [ ] **Create item categories:**

  ```typescript
  type ItemCategory =
    | "equipment" // Permanent stat boosters
    | "consumable" // One-time use items
    | "housing" // Rent/buy living spaces
    | "subscription"; // Recurring cost/benefit
  ```

- [ ] **Create shop UI sections:**
  - Featured items
  - Equipment (permanent)
  - Consumables
  - Housing
  - Owned items tab

### 5.2 Equipment Items (Permanent)

- [ ] **Expand item templates:**

  **Mental Boosters:**
  - Plants (Desk Plant → Indoor Garden)
  - Meditation items (Cushion → Meditation Room Setup)
  - Art/Decor (Poster → Original Artwork)

  **Energy Boosters:**
  - Seating (Yoga Ball → Ergonomic Chair → Standing Desk)
  - Lighting (Desk Lamp → Smart Lights → Daylight System)
  - Exercise (Resistance Band → Home Gym)

  **Programming Skill Boosters:**
  - Tools (Rubber Duck → Multiple Monitors → High-End Workstation)
  - Peripherals (Basic Mouse → Mechanical Keyboard → Complete Setup)

  **Learning Boosters:**
  - Books (Single Book → Library Subscription → Personal Library)
  - Tools (Notebooks → Tablet → Digital Learning Setup)

  **Soft Skills Boosters:**
  - Communication tools
  - Networking accessories

- [ ] **Create item purchase logic**
  - Check if player can afford
  - Check if already owned (for unique items)
  - Deduct money
  - Add to owned items
  - Apply stat bonuses

- [ ] **Create item stat application system**
  - On game load, calculate total bonuses from items
  - Update player stats accordingly

### 5.3 Consumable Items

- [ ] **Create consumable item interface:**

  ```typescript
  interface ConsumableItem {
    id: string;
    name: string;
    description: string;
    cost: number;
    effect: {
      stat: "energy" | "mental" | "programming" | "soft" | "learning";
      amount: number;
      duration?: number; // If temporary boost (in weeks)
    };
    maxStack: number; // How many can player hold
  }
  ```

- [ ] **Create consumable items:**

  **Energy Consumables:**
  - Coffee (+15 energy, cheap)
  - Energy Drink (+25 energy)
  - Power Nap Pillow (+40 energy, expensive)

  **Mental Consumables:**
  - Stress Ball (+10 mental)
  - Spa Day Voucher (+30 mental)
  - Vacation Package (+50 mental, expensive)

  **Temporary Boosts:**
  - Focus Pills (+10 programming for 2 weeks)
  - Social Lubricant (+10 soft skills for 2 weeks)

- [ ] **Create consumable inventory system**
  - Track quantities owned
  - Use item button
  - Confirmation for expensive items

- [ ] **Create use consumable logic**
  - Remove from inventory
  - Apply effect
  - Temporary effects tracking in state

### 5.4 Housing System

- [ ] **Create housing interface:**

  ```typescript
  interface Housing {
    id: string;
    name: string;
    description: string;
    type: "rent" | "buy";
    cost: number; // Rent: weekly, Buy: one-time
    statBonus: {
      energyRecovery: number;
      mentalRecovery: number;
      energyMax?: number;
      mentalMax?: number;
    };
    tier: number;
  }
  ```

- [ ] **Create housing options:**

  **Tier 0 - New Game:**
  - Live with parents ($0/week) - No stats

  **Tier 1 - Starter:**
  - Shared Apartment (rent: $50/week) - Basic stats
  - Studio Apartment (rent: $100/week) - Slightly better

  **Tier 2 - Comfortable:**
  - 1BR Apartment (rent: $200/week)
  - 2BR Apartment (rent: $350/week)

  **Tier 3 - Upscale:**
  - Condo (buy: $50,000) - No rent, good stats
  - Townhouse (buy: $100,000)

  **Tier 4 - Luxury:**
  - Penthouse (buy: $250,000) - Best stats
  - Modern House (buy: $500,000)

- [ ] **Create housing purchase/rent logic**
  - For rent: Add to weekly expenses
  - For buy: One-time deduction, no weekly cost
  - Apply stat bonuses
  - Can only have one housing at a time
  - Selling housing (get partial value back?)

- [ ] **Create housing UI section in shop**
  - Current housing display
  - Available options
  - Comparison tool

### 5.5 Weekly Expense System

- [ ] **Create expense calculation:**

  ```typescript
  interface WeeklyExpenses {
    baseLiving: number; // Base cost of living
    housing: number; // Rent if applicable
    coursePayments: number; // Course installments?
    subscriptions: number; // Any active subscriptions
    total: number;
  }
  ```

- [ ] **Add expense display to UI**
  - Show in header or dashboard
  - Breakdown available on click

- [ ] **Handle insufficient funds scenario**
  - Warning when money is low
  - What happens if can't pay? (Ideas welcome)
    - Forced downgrade housing?
    - Mental penalty?
    - Debt system?

---

## Phase 6: Relationships & Network (Days 11-13)

### 6.1 Contact/Relationship System

- [ ] **Create contact interface:**

  ```typescript
  interface Contact {
    id: string;
    name: string;
    company: string;
    position: string;
    relationshipLevel: "acquaintance" | "friend";
    relationshipScore: number; // 0-100
    metAtEvent: string; // How you met
    weekMet: number;
    canRefer: boolean; // Based on relationship level
    lastInteraction: number; // Week number
  }
  ```

- [ ] **Create relationship mechanics:**
  - Acquaintance: Met at event, basic connection
  - Friend: High relationship score, can refer jobs
  - Relationship score increases through:
    - Working at same company
    - Networking events
    - Random positive interactions
  - Relationship score decreases through:
    - Time without interaction (decay)
    - Negative events

### 6.2 Network Page

- [ ] **Create `/network` route**
  - List all contacts
  - Filter by relationship level
  - Sort by company, relationship score, etc.
  - Contact details on click

- [ ] **Create contact card component:**
  - Name and position
  - Company
  - Relationship indicator
  - "Ask for Referral" button (if friend)
  - Last interaction date

- [ ] **Create contact detail view:**
  - Full information
  - Relationship history
  - Interaction options

### 6.3 Referral System

- [ ] **Create referral mechanics:**

  ```typescript
  function requestReferral(
    contact: Contact,
    player: Player,
  ): {
    success: boolean;
    job: Job | null; // Job they can refer you to
    cooldown: number; // Weeks until can ask again
  };
  ```

- [ ] **Referral benefits:**
  - Higher chance of job acceptance
  - Skip some requirements?
  - Better starting salary?

- [ ] **Create referral UI:**
  - Button on contact card
  - Confirmation dialog
  - Result modal (success/failure)
  - Cooldown indicator

### 6.4 Ways to Meet Contacts

- [ ] **Through work:**
  - Random chance each week to meet coworker
  - Higher chance at larger companies
  - Position based on job level

- [ ] **Through events:**
  - Networking events (random events)
  - Conferences
  - Meetups

- [ ] **Through courses:**
  - Chance to meet fellow student
  - Online course = lower chance
  - In-person (if added) = higher chance

---

## Phase 7: Events System (Days 13-15)

### 7.1 Event System Foundation

- [ ] **Create event interface:**

  ```typescript
  interface GameEvent {
    id: string;
    title: string;
    description: string;
    type: "positive" | "negative" | "neutral" | "choice";
    category: EventCategory;

    // Conditions for event to trigger
    conditions: {
      minWeek?: number;
      maxWeek?: number;
      requiresJob?: boolean;
      requiresUnemployed?: boolean;
      minMental?: number;
      maxMental?: number;
      minMoney?: number;
      jobType?: string;
      // ... etc
    };

    // Probability weight (higher = more likely)
    weight: number;

    // What happens
    effects: EventEffect[];

    // For choice events
    choices?: EventChoice[];

    // Can this repeat?
    unique: boolean;
    cooldownWeeks?: number;
  }

  interface EventEffect {
    type: "stat" | "money" | "relationship" | "job" | "item";
    target: string;
    value: number;
  }

  interface EventChoice {
    text: string;
    effects: EventEffect[];
    requirements?: Record<string, number>;
  }
  ```

- [ ] **Create event trigger system:**
  ```typescript
  function rollForEvents(gameState: GameState): GameEvent[] {
    // Filter events by conditions
    // Weight probabilities
    // Roll for each eligible event
    // Return triggered events
  }
  ```

### 7.2 Event Categories & Examples

- [ ] **Create work-related events:**

  **Positive:**
  - 🎉 "Bonus Season" - Company gives unexpected bonus (+money)
  - 📈 "Project Success" - Your project was a hit (+programming XP)
  - 🤝 "New Team Member" - Meet a new colleague (+contact)
  - ⭐ "Recognition" - Manager praises your work (+soft skills)
  - 🎁 "Company Perk" - Free gym membership (+energy recovery)

  **Negative:**
  - 🐛 "Production Bug" - Critical bug in your code (-mental, urgent task)
  - 😤 "Difficult Client" - Demanding client interaction (-mental)
  - 📉 "Layoffs Announced" - Company downsizing (-mental, risk of losing job)
  - 💢 "Coworker Conflict" - Argument with colleague (-relationship)
  - 🏢 "Crunch Time" - Mandatory overtime (-energy, -mental)

  **Neutral/Choice:**
  - 📋 "New Project" - Choose between risky/safe project
  - 🔄 "Team Shuffle" - New team assignment

- [ ] **Create personal events:**

  **Positive:**
  - 💵 "Found Money" - Found cash on the ground (+money)
  - 🎲 "Lucky Day" - Everything goes right (+energy, +mental)
  - 📱 "Old Friend Calls" - Reconnect with contact (+relationship)
  - 🏆 "Side Project Success" - Personal project gains traction (+programming)

  **Negative:**
  - 🤒 "Caught Cold" - Feeling sick (-energy for several weeks)
  - 💸 "Unexpected Expense" - Something broke (-money)
  - 😰 "Burnout Warning" - Pushed too hard (-mental)
  - 🌧️ "Rough Week" - Just a bad week (-mental, -energy)

- [ ] **Create networking events (opt-in):**
  - 🎤 "Tech Meetup" - Local developer meetup (chance to meet contacts)
  - 🎓 "Conference Invitation" - Attend tech conference (costs money, good rewards)
  - 🍻 "After-Work Drinks" - Coworkers invite you out (costs time, builds relationships)
  - 💼 "Industry Mixer" - Formal networking event (chance for job leads)

- [ ] **Create job opportunity events:**
  - 📧 "Recruiter Email" - Random job offer appears
  - 👋 "Friend's Referral" - Contact offers job lead
  - 🏢 "Company Acquisition" - Your company gets bought (effects vary)
  - 🚀 "Startup Opportunity" - Chance to join early-stage startup

### 7.3 Event UI

- [ ] **Create event modal component:**
  - Event title with emoji
  - Illustration or icon
  - Description text
  - Effects preview
  - For choice events: Show options with outcomes
  - Dismiss/confirm button

- [ ] **Create event notification system:**
  - Queue multiple events
  - Show one at a time
  - Can't dismiss until acknowledged

- [ ] **Create event history/log:**
  - Accessible from settings or separate page
  - Show past events with dates
  - Filter by category

### 7.4 Special Events

- [ ] **Create milestone events:**
  - First job anniversary
  - First promotion
  - First $10,000 saved
  - etc.

- [ ] **Create seasonal events (optional):**
  - Holiday bonus
  - Summer slowdown
  - End of year reviews

---

## Phase 8: Achievements (Days 15-17)

### 8.1 Achievement System

- [ ] **Create achievement interface:**

  ```typescript
  interface Achievement {
    id: string;
    name: string;
    description: string;
    icon: string;
    category: AchievementCategory;

    // Progress tracking
    type: "boolean" | "counter" | "threshold";
    targetValue?: number;

    // Requirements
    condition: (state: GameState) => boolean | number;

    // Rewards
    rewards: AchievementReward[];

    // UI
    isSecret: boolean; // Hidden until unlocked
    rarity: "common" | "uncommon" | "rare" | "epic" | "legendary";
  }

  interface AchievementReward {
    type: "theme" | "minigame" | "item" | "title" | "cosmetic";
    id: string;
    description: string;
  }
  ```

### 8.2 Achievement Categories & List

- [ ] **Career Achievements:**
  - "First Day" - Get your first job _(unlocks: nothing, just starter)_
  - "Moving Up" - Get your first promotion
  - "Senior Developer" - Reach Senior level
  - "Team Leader" - Become a Team Lead
  - "Big Tech Dreamer" - Work at a Big Tech company
  - "Startup Survivor" - Work at 3 different startups
  - "Career Hopper" - Have 10 different jobs
  - "Loyal Employee" - Stay at one company for 52 weeks
  - "Six Figures" - Earn $100,000+ salary

- [ ] **Wealth Achievements:**
  - "First Thousand" - Save $1,000
  - "Emergency Fund" - Save $10,000
  - "Comfortable" - Save $50,000
  - "Wealthy" - Save $100,000
  - "Millionaire" - Save $1,000,000 _(unlocks: "Gold" theme)_

- [ ] **Skill Achievements:**
  - "Polyglot" - Learn 5 programming languages
  - "Framework Collector" - Learn 5 frameworks
  - "Specialist" - Max out one specialization
  - "Jack of All Trades" - Have 50+ in all specializations
  - "Master Programmer" - Reach 100 programming skill
  - "People Person" - Reach 100 soft skills

- [ ] **Task Achievements:**
  - "First Task" - Complete your first task
  - "Productive Week" - Complete 3 tasks in one week
  - "Task Master" - Complete 100 tasks _(unlocks: new minigame)_
  - "Speedrunner" - Complete a hard task in 1 week
  - "Perfectionist" - Complete 10 tasks without using minigames

- [ ] **Learning Achievements:**
  - "Student" - Complete your first course
  - "Scholar" - Complete 10 courses
  - "Never Stop Learning" - Complete 25 courses _(unlocks: Monokai theme)_
  - "Budget Learner" - Complete 5 free courses

- [ ] **Social Achievements:**
  - "Networker" - Have 10 contacts
  - "Popular" - Have 25 contacts
  - "Best Friends" - Have 5 friends _(unlocks: Solarized theme)_
  - "Referral King" - Get 5 jobs through referrals

- [ ] **Survival Achievements:**
  - "Survivor" - Play for 52 weeks (1 year)
  - "Veteran" - Play for 260 weeks (5 years)
  - "Legend" - Play for 520 weeks (10 years)
  - "Close Call" - Recover from <10 mental
  - "Balanced Life" - Keep mental and energy above 80 for 10 weeks

- [ ] **Secret Achievements:**
  - "Easter Egg Hunter" - Find a hidden feature
  - "Speed Runner" - Reach Senior level in under 100 weeks
  - "Minimalist" - Buy no items for 52 weeks

### 8.3 Achievement UI

- [ ] **Create `/achievements` route**
  - Grid of achievement cards
  - Filter by category
  - Filter by unlocked/locked
  - Progress indicators for counter achievements
  - Sort by rarity

- [ ] **Create achievement card component:**
  - Icon
  - Name
  - Description
  - Progress bar (if applicable)
  - Reward preview
  - Locked state (silhouette/blur)

- [ ] **Create achievement unlock notification:**
  - Toast/modal when achievement unlocks
  - Celebratory animation
  - Show reward
  - Option to view all achievements

- [ ] **Create achievement detail modal:**
  - Full description
  - How to unlock (if not secret)
  - Reward details
  - Unlock date (if unlocked)

### 8.4 Achievement Rewards Implementation

- [ ] **Theme unlocks:**
  - Add to player's `unlockedThemes` array
  - Notification with preview
  - Auto-apply option?

- [ ] **Minigame unlocks:**
  - Add to available minigames
  - Tutorial for new minigame

- [ ] **Item unlocks:**
  - Add to player inventory
  - Special "achievement" item tag

---

## Phase 9: Settings & Themes (Days 17-18)

### 9.1 Settings Page

- [ ] **Create `/settings` route**
  - Organized sections
  - Clear labels
  - Immediate preview where applicable

- [ ] **Settings sections:**

  **Language:**
  - Language selector (English / Español)
  - Auto-detect option

  **Theme:**
  - Theme selector with previews
  - Show locked themes (with unlock requirements)
  - Light/Dark quick toggle

  **Audio:**
  - Master volume slider
  - Music volume slider
  - Sound effects volume slider
  - Mute all toggle

  **Accessibility:**
  - Vibration toggle (for mobile)
  - Screen shake toggle
  - Reduced motion toggle
  - High contrast mode?

  **Data:**
  - Export save data
  - Import save data
  - Reset game button (with multiple confirmations)
  - Clear cache button

  **About:**
  - Version number
  - Credits
  - Links (GitHub, etc.)

### 9.2 Settings State & Persistence

- [ ] **Create settings interface:**

  ```typescript
  interface GameSettings {
    // Language
    language: "en" | "es";

    // Theme
    theme: ThemeId;

    // Audio
    masterVolume: number; // 0-100
    musicVolume: number; // 0-100
    soundVolume: number; // 0-100
    isMuted: boolean;

    // Accessibility
    vibrationEnabled: boolean;
    screenShakeEnabled: boolean;
    reducedMotion: boolean;

    // Other
    hasSeenTutorial: boolean;
    hasSeenStorageWarning: boolean;
  }
  ```

- [ ] **Create settings persistence**
  - Save to localStorage
  - Apply on load
  - Sync with Zustand store

### 9.3 Theme Implementation

- [ ] **Create theme CSS variables:**

  ```css
  :root {
    --color-primary: ...;
    --color-secondary: ...;
    --color-background: ...;
    --color-surface: ...;
    --color-text: ...;
    /* etc. */
  }

  [data-theme="light"] {
    --color-primary: ...;
    /* etc. */
  }

  [data-theme="brogrammer"] {
    --color-primary: ...;
    /* etc. */
  }
  ```

- [ ] **Update Tailwind to use CSS variables**

- [ ] **Create theme preview component**
  - Small preview cards showing color scheme
  - Mini mockup of UI with theme applied

- [ ] **Implement theme switching:**
  - Instant preview
  - Persist selection
  - Apply on page load

### 9.4 Theme Definitions

- [ ] **Dark Theme (default):**
  - Current color scheme
  - Slate/gray backgrounds
  - White text

- [ ] **Light Theme:**
  - White/light gray backgrounds
  - Dark text
  - Softer accent colors

- [ ] **Brogrammer Theme:** _(unlockable)_
  - Dark background with neon accents
  - Cyan, magenta, yellow highlights
  - "Hacker" aesthetic

- [ ] **Monokai Theme:** _(unlockable)_
  - Classic dark IDE colors
  - Green, pink, orange, yellow accents
  - Brown-ish dark background

- [ ] **Dracula Theme:** _(unlockable)_
  - Purple-ish dark background
  - Pink, cyan, green accents
  - Popular VS Code theme colors

- [ ] **Nord Theme:** _(unlockable)_
  - Blue-gray cool tones
  - Soft, muted colors
  - Arctic-inspired

- [ ] **Solarized Theme:** _(unlockable)_
  - Blue-green background
  - Orange and yellow accents
  - Classic developer theme

---

## Phase 10: Sound & Final Polish (Days 18-20)

### 10.1 Sound System Foundation

- [ ] **Create sound manager:**

  ```typescript
  interface SoundManager {
    playSound: (soundId: SoundId) => void;
    playMusic: (trackId: MusicId) => void;
    stopMusic: () => void;
    setVolume: (type: "master" | "music" | "sound", value: number) => void;
    mute: () => void;
    unmute: () => void;
  }
  ```

- [ ] **Set up audio context**
  - Handle browser autoplay policies
  - User interaction requirement for audio

- [ ] **Create sound hook:**
  ```typescript
  function useSound() {
    // Access sound manager
    // Convenience functions for common sounds
  }
  ```

### 10.2 Sound Effects

- [ ] **Define sound effects needed:**
  - UI sounds:
    - Button click
    - Navigation
    - Modal open/close
    - Success (achievement, task complete)
    - Failure (game over, rejection)
    - Notification
  - Game sounds:
    - Week advance
    - Money gained
    - Money spent
    - Level up
    - Stat change (positive)
    - Stat change (negative)
    - Event notification
  - Minigame sounds:
    - Correct
    - Wrong
    - Time warning
    - Complete

- [ ] **Source or create sound effects**
  - Use royalty-free sounds
  - Keep file sizes small
  - Consistent style

- [ ] **Implement sound triggers throughout app**

### 10.3 Background Music

- [ ] **Define music tracks:**
  - Main menu/dashboard theme
  - Work/task theme
  - Shop theme
  - Tense/low mental theme
  - Victory/celebration theme

- [ ] **Source or create music**
  - Looping tracks
  - Royalty-free
  - Lo-fi/chill developer vibe?

- [ ] **Implement music system**
  - Play appropriate track based on screen
  - Smooth transitions
  - Loop seamlessly

### 10.4 Haptic Feedback (Mobile)

- [ ] **Create vibration patterns:**

  ```typescript
  const VIBRATION_PATTERNS = {
    buttonPress: [10],
    success: [50, 50, 50],
    failure: [100, 50, 100],
    achievement: [50, 30, 50, 30, 100],
    warning: [200],
  };
  ```

- [ ] **Implement vibration triggers**
  - Check if vibration API available
  - Respect settings toggle
  - Trigger on appropriate events

### 10.5 Screen Shake

- [ ] **Create screen shake utility:**

  ```typescript
  function triggerScreenShake(intensity: "light" | "medium" | "heavy") {
    // CSS animation for shake effect
    // Respect settings toggle
  }
  ```

- [ ] **Trigger screen shake on:**
  - Game over
  - Critical warnings
  - Negative events
  - Optional: minigame failures

### 10.6 Final Polish & Bug Fixes

- [ ] **Cross-browser testing**
  - Chrome
  - Firefox
  - Safari
  - Edge
  - Mobile browsers

- [ ] **Responsive design verification**
  - Test on various screen sizes
  - Mobile-first check
  - Tablet view
  - Desktop view

- [ ] **Performance optimization**
  - Lazy loading
  - Code splitting
  - Asset optimization
  - State management efficiency

- [ ] **Accessibility audit**
  - Keyboard navigation
  - Screen reader compatibility
  - Color contrast
  - Focus indicators

- [ ] **Bug fixing pass**
  - Comprehensive testing
  - Edge cases
  - State management bugs
  - UI glitches

---

## Future Considerations (Post-Launch)

These features are intentionally left out of the initial 20-day scope but are documented for future implementation:

### Low Priority Features

- [ ] **Stock Market / Investments**
  - Buy/sell stocks
  - Market fluctuations
  - Dividends
  - Risk/reward balancing

- [ ] **Notifications**
  - Browser notifications
  - Reminder system
  - Event alerts

### Potential Future Features

- [ ] **Freelancing System**
  - Side gigs
  - Flexible work
  - Client management

- [ ] **Personal Projects**
  - Build portfolio
  - Passive income
  - Skill showcase

- [ ] **Certifications**
  - Industry certifications
  - Exam system
  - Career benefits

- [ ] **Mentorship**
  - Mentor relationships
  - Teaching others
  - Knowledge transfer

- [ ] **Company Starting**
  - Start your own company
  - Hire employees
  - Build products

---

## Reference: All Pages

| Route           | Name         | Description                           | Priority |
| --------------- | ------------ | ------------------------------------- | -------- |
| `/`             | Dashboard    | Main game hub, stats, current task    | Core     |
| `/jobs`         | Job Search   | Browse and apply for jobs             | Core     |
| `/job`          | Current Job  | Current job details, tasks, promotion | Core     |
| `/courses`      | Courses      | Browse and enroll in courses          | Core     |
| `/shop`         | Shop         | Buy items, housing, consumables       | Core     |
| `/player`       | Profile      | Player stats, customization           | Core     |
| `/network`      | Network      | Contacts and relationships            | Medium   |
| `/achievements` | Achievements | Achievement tracking and rewards      | Medium   |
| `/settings`     | Settings     | Game settings and preferences         | Core     |

---

## Reference: All Interfaces

```typescript
// Core Game State
interface GameState { ... }

// Player
interface Player { ... }

// Jobs
interface Job { ... }
interface JobTemplate { ... }

// Tasks
interface Task { ... }
interface TaskMinigame { ... }

// Courses
interface Course { ... }
interface FinalProject { ... }

// Items
interface Item { ... }
interface ConsumableItem { ... }
interface Housing { ... }

// Relationships
interface Contact { ... }

// Events
interface GameEvent { ... }
interface EventEffect { ... }
interface EventChoice { ... }

// Achievements
interface Achievement { ... }
interface AchievementReward { ... }

// Settings
interface GameSettings { ... }
interface Theme { ... }
```

---

## Reference: Random Events List

### Work Events

| Event             | Type     | Effects              |
| ----------------- | -------- | -------------------- |
| Bonus Season      | Positive | +Money               |
| Project Success   | Positive | +Programming XP      |
| New Team Member   | Positive | +Contact             |
| Recognition       | Positive | +Soft Skills         |
| Production Bug    | Negative | -Mental, Urgent Task |
| Difficult Client  | Negative | -Mental              |
| Layoffs Announced | Negative | -Mental, Job Risk    |
| Coworker Conflict | Negative | -Relationship        |
| Crunch Time       | Negative | -Energy, -Mental     |

### Personal Events

| Event              | Type     | Effects                  |
| ------------------ | -------- | ------------------------ |
| Found Money        | Positive | +Money                   |
| Lucky Day          | Positive | +Energy, +Mental         |
| Old Friend Calls   | Positive | +Relationship            |
| Caught Cold        | Negative | -Energy (multiple weeks) |
| Unexpected Expense | Negative | -Money                   |
| Burnout Warning    | Negative | -Mental                  |

### Networking Events (Opt-in)

| Event             | Cost         | Potential Reward |
| ----------------- | ------------ | ---------------- |
| Tech Meetup       | Time         | Contacts         |
| Conference        | Money + Time | Contacts, Skills |
| After-Work Drinks | Time         | Relationship     |
| Industry Mixer    | Money        | Job Leads        |

### Job Events

| Event               | Type     | Effects       |
| ------------------- | -------- | ------------- |
| Recruiter Email     | Neutral  | New Job Offer |
| Friend's Referral   | Positive | Job Lead      |
| Company Acquisition | Variable | Various       |
| Startup Opportunity | Choice   | Risk/Reward   |

---

## Reference: Achievements List

### Career (10)

- First Day
- Moving Up
- Senior Developer
- Team Leader
- Big Tech Dreamer
- Startup Survivor
- Career Hopper
- Loyal Employee
- Six Figures
- CEO (Future?)

### Wealth (5)

- First Thousand
- Emergency Fund
- Comfortable
- Wealthy
- Millionaire → **Unlocks: Gold Theme**

### Skills (6)

- Polyglot
- Framework Collector
- Specialist
- Jack of All Trades
- Master Programmer
- People Person

### Tasks (5)

- First Task
- Productive Week
- Task Master → **Unlocks: New Minigame**
- Speedrunner
- Perfectionist

### Learning (4)

- Student
- Scholar
- Never Stop Learning → **Unlocks: Monokai Theme**
- Budget Learner

### Social (4)

- Networker
- Popular
- Best Friends → **Unlocks: Solarized Theme**
- Referral King

### Survival (5)

- Survivor (1 year)
- Veteran (5 years)
- Legend (10 years) → **Unlocks: Dracula Theme**
- Close Call
- Balanced Life → **Unlocks: Nord Theme**

### Secret (3+)

- Easter Egg Hunter
- Speed Runner → **Unlocks: Brogrammer Theme**
- Minimalist

---

## Development Notes

### Coding Standards

- TypeScript strict mode
- Functional components with hooks
- Zustand for state management
- TanStack Router for navigation
- Tailwind CSS for styling
- i18next for internationalization

### File Organization

```
src/
├── components/          # Reusable UI components
├── routes/              # Page components
├── store/               # Zustand store
├── gameEngine/          # Game logic
│   ├── interfaces/      # TypeScript interfaces
│   ├── generation/      # Procedural generation
│   └── systems/         # Game systems (events, achievements, etc.)
├── data/                # Static data
├── locales/             # Translation files
├── hooks/               # Custom React hooks
├── utils/               # Utility functions
├── assets/              # Images, sounds, etc.
└── styles/              # Global styles, themes
```

### Testing Strategy

- Manual testing during development
- Consider adding Vitest for critical game logic
- Playtest for balance

---

## Changelog

| Date       | Changes                 |
| ---------- | ----------------------- |
| 2026-01-15 | Initial roadmap created |

---

**Good luck with the development! 🚀**
