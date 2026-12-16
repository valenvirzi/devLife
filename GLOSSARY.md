# DevLife

A developer career roguelite simulation game where a player manages their time, energy, focus, skills, and finances across a weekly career run.

## Language

### Core Loop & Vitals

**Week**:
The fundamental unit of in-game time; advancing a **Week** processes salary, living expenses, stat recovery, job stress, deadlines, job market turnover, and **Random Events**.
_Avoid_: Turn, tick, round

**Energy**:
The player's renewable weekly action budget spent to work on **Job Tasks** and **Final Projects**.
_Avoid_: Stamina, action points, AP

**Focus**:
The player's mental bandwidth and burnout resistance, drained by job stress and restored by recovery, **Decompress**, **Passive Items**, or **Consumables**.
_Avoid_: Mental health, sanity, mood

**Decompress**:
An active recovery action that converts spare **Energy** into immediate **Focus** recovery, serving as a tactical trade-off against deadlines and an escape valve from **Burnout**.
_Avoid_: Rest, sleep, meditate

**Work Session**:
One unit of effort on a **Job Task** or **Final Project** that spends a fixed amount of **Energy** for a skill-scaled amount of progress.
_Avoid_: Click, tap, work tick

**Crunch**:
Running as many **Work Sessions** as **Energy** allows in a single action.
_Avoid_: Auto-work, bulk work

**Focused Session**:
An optional **Work Session** played as a **Minigame**, costing extra **Focus** and granting bonus progress by grade.
_Avoid_: Minigame session, challenge mode

**Minigame**:
A 10–20 second skill round (such as Bug Squash or Word Rain) played inside a **Focused Session**.
_Avoid_: Mini-game, puzzle, QTE

**Focus Streak**:
The count of consecutive **Focused Sessions** graded B or better, boosting their bonus progress.
_Avoid_: Combo, chain

### Career Run & Outcomes

**Career Run**:
A single playthrough starting at age 18 and ending upon achieving the chosen **Career Goal**, reaching the **Career Horizon**, or failing via **Burnout** or **Bankruptcy**.
_Avoid_: Session, match, campaign

**Career Goal**:
The player-selected win objective for a **Career Run** (such as reaching Lead, hitting a savings target, or mastering multiple tracks).
_Avoid_: Quest, mission, achievement

**Career Horizon**:
The 520-**Week** (10-year) finish line of a standard **Career Run**, which triggers a graded **Career Scorecard** with an option to continue in endless mode.
_Avoid_: Retirement limit, time cap

**Career Scorecard**:
The end-of-run summary grading the player's **Career Run** (S through D) based on peak seniority, net worth, skills, and completed work.
_Avoid_: Results screen, leaderboard

**Burnout**:
A defeat condition triggered when **Focus** remains at zero across a second consecutive **Week** boundary after a one-**Week** warning.
_Avoid_: Mental breakdown, exhaustion death

**Bankruptcy**:
A defeat condition triggered when the player's cash stays negative past the debt grace period or falls below the insolvency floor.
_Avoid_: Game over by debt, broke

### Jobs & Learning

**Job Offer**:
A time-limited opening on the job market from a specific company with skill requirements, competition, and a chance to expire each **Week**.
_Avoid_: Listing, vacancy, contract offer

**Job Task**:
A work assignment for the player's active job progressed by spending **Energy** before its **Week** deadline; repeated missed deadlines lead to firing.
_Avoid_: Ticket, assignment, sprint

**Conversion Offer**:
An invitation to promote into the next seniority tier when a fixed-term Intern or Trainee contract concludes with satisfactory performance.
_Avoid_: Renewal, return offer

**Course**:
A free or paid learning enrollment completed by finishing its **Final Project** before its **Week** deadline to earn skill gains, XP, and Learning growth.
_Avoid_: Class, tutorial, bootcamp

**Final Project**:
The hands-on deliverable of an active **Course** progressed by spending **Energy**.
_Avoid_: Capstone, exam, assignment

### Progression, Economy & Events

**Perk**:
A permanent, run-scoped modifier chosen from a three-card **Perk Draft** earned upon leveling up.
_Avoid_: Skill point, talent, buff

**Perk Draft**:
The roguelite selection of three random **Perks** presented when claiming a level-up upgrade.
_Avoid_: Upgrade screen, level-up menu

**Passive Item**:
A permanent shop purchase that grants ongoing stat bonuses while owned, may add **Weekly Upkeep**, and can be resold at a discount for emergency cash.
_Avoid_: Equipment, gear, upgrade

**Lifestyle Item**:
A tiered **Passive Item** (housing or commute) whose higher tier replaces the previous tier's **Weekly Upkeep** and bonuses.
_Avoid_: Housing module, living tier

**Consumable**:
A single-use shop item held in inventory and activated on demand for immediate **Energy** or **Focus** recovery.
_Avoid_: Potion, boost, snack

**Weekly Upkeep**:
The recurring **Week**-over-**Week** expense added by owned subscriptions and **Lifestyle Items** on top of base living costs.
_Avoid_: Rent, maintenance fee, bills

**Random Event**:
A periodic narrative encounter between **Weeks** offering meaningful choices with stat, cash, or career trade-offs that differentiate each **Career Run**.
_Avoid_: Pop-up, incident, encounter

### Meta Progression

**Achievement**:
A cross-run milestone that unlocks permanently once met in any **Career Run**, sometimes granting an **Unlockable Theme**, **Background**, **Challenge Modifier**, or **Minigame** variant.
_Avoid_: Trophy, badge, quest

**Unlockable Theme**:
A cross-run visual transformation (color palette or full UI design style) permanently unlocked by earning its **Achievement**.
_Avoid_: Skin, color scheme

**Background**:
The starting origin chosen at New Career Setup that shifts a **Career Run**'s starting stats, cash, and obligations without granting permanent power.
_Avoid_: Class, origin, character

**Challenge Modifier**:
An optional handicap chosen at New Career Setup that makes a **Career Run** harder in exchange for **Career Scorecard** points.
_Avoid_: Difficulty, mutator, hard mode

**Run Log**:
The capped timeline of key moments in a **Career Run** (jobs, promotions, courses, event choices) retold on the **Career Scorecard**.
_Avoid_: History, journal, event log
