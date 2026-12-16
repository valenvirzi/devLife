# 03 · Minigames (Focused Sessions)

Decision record: [ADR-0005](../adr/0005-minigames-as-optional-focused-sessions.md). Owner decisions (2026-12-15): minigames are optional, rounds last 10–20 s (Keyword Guess is the exception at ≤ 60 s), they give grades and streaks, variants unlock through Achievements, failure costs Focus, and the minigame is **drawn at random** from the context's pool. Concepts come from the owner. Adding one must be a self-contained, registry-only change.

**Originality rule:** several concepts are inspired by familiar games (find-the-character, the five-letter word guesser, brain-training card matching, whack-a-mole). We reuse the *mechanic* only. Names, art, characters and layout are our own and dev-themed. No reference game's names, characters or visual identity appear anywhere in code, copy or assets.

## Roster

| Minigame | Inspired by (owner's idea) | Mechanic | Pools | Round | Launch |
| --- | --- | --- | --- | --- | --- |
| [Bug Squash](#bug-squash) | — | Tap bugs crawling along code lines, avoid friendly decoys | Job Task | 12–18 s | **v1** `[live]` |
| [Word Rain](#word-rain) | Word Rain | Code words fall; type any visible word to clear it | Final Project | 15–20 s | **v1** `[live]` (replaces the earlier "Typing Sprint") |
| [Spot the Bug](#spot-the-bug) | "Find Luigi" | Find the one bug in a crowd of moving lookalike icons | Job Task, Final Project | 15 s | **v1** `[live]` |
| [Commit Match](#commit-match) | Lumosity-style swipe | Swipe right if the card matches the previous one, left if not | Job Task, Final Project | 20 s | **v1** `[live]` |
| [Keyword Guess](#keyword-guess) | Wordle | Guess the course-tech keyword with letter hints | Final Project | ≤ 60 s | **v1** `[live]` |
| [Deploy Mash](#deploy-mash) | Click Spammer | Mash to fill the deploy bar | Job Task | 8–10 s | **v1** `[live]` |
| Precision Bar | Precision Bar | Tap when a sweeping marker is in the target zone; several hits, speeding up, centre = bonus | — | 10–15 s | [backlog](#post-launch-backlog) |
| Hold & Release | Hold and Release | Hold to charge a gauge that may overshoot; release inside the green zone; the zone shrinks and moves | — | 10–15 s | [backlog](#post-launch-backlog) |
| Whack-a-Bug | Whack-a-mole | Bugs pop out of a grid of files/server racks; possible Bug Squash variant | — | 15 s | [backlog](#post-launch-backlog) |

**Pools:** Job Task = Bug Squash, Spot the Bug, Commit Match, Deploy Mash. Final Project = Word Rain, Keyword Guess, Spot the Bug, Commit Match. The host draws at random from the pool, never repeating the previous draw. Achievement-unlocked variants join the pool once unlocked. Soft-skill pools for interviews and promotions are a [proposal](#proposed-soft-skill-contexts-owner-review).

## Focused Session flow

1. On a Job Task or Final Project card, next to **Work**, the player taps **Focus** (crosshair icon). It shows its cost: the same Energy as a Work Session **+ 5 Focus**.
2. The host draws a minigame and opens a full-screen sheet: title, one-line rules with a tiny animated demo, and a **3-2-1** countdown.
3. The round plays.
4. Results screen: score, **grade**, progress earned (base + bonus, animated into the bar), streak change. One button: **Continue**.
5. The engine applies the result through the existing seam: `workOnJobTask(state, bonusProgress)` / `workOnCourseFinalProject(state, bonusProgress)`.

A player can leave a round early. Leaving counts as grade **F**.

## Grades and payoff

Minigames return a normalized `performance` in [0, 1]. The pure engine maps it to a grade:

| Grade | performance | Bonus progress (× base session progress) | Extra |
| --- | --- | --- | --- |
| S | ≥ 0.9 | +150% | streak +1 |
| A | ≥ 0.75 | +100% | streak +1 |
| B | ≥ 0.55 | +50% | streak +1 |
| C | ≥ 0.35 | +20% | streak resets |
| F | < 0.35 | +0% | streak resets, **−5 extra Focus** (total −10) |

- The base session progress is always awarded, so a Focused Session is never worse in progress than plain Work. Its risk lives in Focus.
- **Long-round multiplier:** a definition may declare `payoffMultiplier` (Keyword Guess ×1.5) to compensate for a longer round.
- Lucky Break crits roll as normal on the base part.
- Starting numbers only. The simulator models an "average player" grade distribution (e.g. 15% S, 30% A, 30% B, 15% C, 10% F), and tuning keeps minigames worth it without making plain Work feel bad.

## Streaks

- `focusStreak` (run state) counts consecutive B-or-better rounds.
- Each streak step adds **+10% bonus progress, max +50%** (at 5).
- Streak milestones: 5 gives a small XP burst (+50 XP × tier), 10 gives an achievement.
- The streak survives Week advances. Only a C/F grade resets it.
- The streak is shown as a flame chip on the work card with a "heat" animation tier at 3, 5 and 10.

## Framework contract

```
src/gameEngine/minigames/
  focusedSession.ts      // pure: grade from performance, bonus calc, streak update, focus cost, resolveFocusedSession
  pool.ts                // pure: MinigameDefinition, pool draw, seeded rng, payoff multiplier
  registry.ts            // MinigameDefinition[] (one definition per minigame)
src/components/minigames/
  FocusedSessionHost.tsx // draw, rules, countdown, timer, results; wires engine through the store
  FocusButton.tsx        // Focus button + streak chip on the work cards
  components.ts          // id -> { Component, Demo? } (one line per minigame)
  <minigameId>/          // Component.tsx + score.ts (+ score.test.ts) per minigame
src/data/codeVocabulary.ts // keywords, answers, valid guesses and symbols per course tech
```

**Adding a minigame:** add its `MinigameDefinition` to `registry.ts`, add its folder under `components/minigames/`, and add one line to `components.ts`. The host, pool draw, grading, streak and results need no changes. `debugTap` (dev flag only, never drawn in production builds) is the pipeline test.

- `MinigameDefinition`: `id`, `titleKey`, `rulesKey`, `pools: ("jobTask" | "finalProject" | …)[]`, `durationFor(difficulty)`, `difficultyParams(difficulty, techKey?)`, `payoffMultiplier?`, `variants?`, `assist?: "tapAssist"`, `devOnly?`, and a component (registered in `components.ts`) taking `{ params, seed, durationMs, assist, techKey, onFinish(performance) }`.
- **Cost timing:** Energy and Focus are charged when the round ends, together with the result, so a reload mid-round never loses resources. The Focus button needs Energy for one session and 5 Focus up front. Leaving during play reports F (−10 Focus total); cancelling at the rules or countdown screen is free.
- **Streak bonus** uses the streak entering the round: `bonus = base × grade multiplier × (1 + streak bonus) × payoff multiplier`, rounded to whole progress points. The XP burst (+50 × tier, tier = task or Final Project difficulty) fires once when the streak reaches 5.
- **Assists** stack to the lowest cap: Extended time caps at A, Tap assist (only for definitions with `assist: "tapAssist"`; also switched on by Extended time for them) caps at B.
- **Deterministic:** a round receives a seed, so tests and replays are reproducible.
- **Pool draw** (pure, tested): eligible = minigames in the pool + unlocked variants; uniform random; never repeat the last `minigameId`.
- Components own only input and rendering. Scoring normalisation lives in each minigame's pure `score.ts`.
- **Settings:** "Minigames" toggle (off hides the Focus button). **Extended time** assist: +50% duration, grade capped at A. Minigames that duration can't help declare their own assist (Deploy Mash below).
- Reduced motion: gameplay motion stays, decorative particles and screen shake go.
- Shared code-flavoured data (keywords per tech, code symbols) lives in `src/data/codeVocabulary.ts`, reused by Word Rain, Keyword Guess and Commit Match. Tokens are code and stay the same in every language.

## Bug Squash `[live]`

*Job Task pool.* A code editor panel (6–8 lines of themed, syntax-coloured fake code). **Bugs** crawl in from the line gutters along the lines toward the right edge. Tap a bug to squash it (splat + crunch SFX + haptic tick via `minigameAction` FeedbackEvents). A bug that reaches the end of its line **escapes** and turns the line red.

- **Features** (friendly sparkles: "✨ PR approved") also cross the board. Tapping one is a wrong tap (screen nudge + −points). This adds judgement, not just reflex.
- Difficulty (task difficulty 1–3) scales duration, code lines, spawn interval, crawl speed, feature ratio, and max concurrent entities:

| Difficulty | Duration | Lines | Spawn interval | Crawl speed (board/s) | Feature ratio | Max concurrent |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 12 s | 6 | 950 ms | 0.24 | 20% | 4 |
| 2 | 15 s | 7 | 780 ms | 0.30 | 25% | 5 |
| 3 | 18 s | 8 | 620 ms | 0.37 | 30% | 6 |

- `performance = clamp((squashed − 0.5×wrongTaps) / spawned, 0, 1)`.
- Visuals follow theme tokens (the CRT theme gets green phosphor bugs; Neo-Brutalism gets chunky outlined bugs).
- Unlockable variants: **Prod Outage** (faster, more bugs, +25% payoff), **Night Shift** (dark board, bugs glow).
- Lifetime counter `bugsSquashed` is written to `achievements.counters.bugsSquashed`.

## Word Rain

*Final Project pool.* Replaces the earlier Typing Sprint design. Keywords from the course tech (`react`: `useEffect`, `props`; `sql`: `SELECT`, `JOIN`; `python`: `def`, `yield`…) fall from the top at staggered speeds, 2–5 on screen at once. Typing a visible word (matching prefix highlights live on every candidate) destroys it on completion with a burst. A word that reaches the bottom **lands** (a small "build error" crack on the floor).

- Choosing which word to type first is the skill: faster words fall nearer the floor.
- Tier scales word length, fall speed and the concurrent count. Duration 15 s (tier 1–2), 20 s (tier 3–5).
- `performance = 0.75 × cleared / spawned + 0.25 × accuracy` (accuracy = correct keystrokes / all keystrokes).
- **Input modes:** *Type mode* for physical keyboards. *Tap mode* (**Word Catch**) for touch devices: the default when `(pointer: coarse)` and no physical keystroke has been seen this round. A keystroke switches the round to Type mode, and a Settings override forces either mode.
- **Word Catch (tap mode) must not be easier than typing.** Tapping a word is trivial, so the challenge moves from fingers to reading:
  - **Decoys:** 40–60% of falling words are decoys: near-miss typos of real keywords (`useEfect`, `SLECT`, `lamda`), keywords from *other* techs (`SELECT` in a React round), and case or symbol traps (`Def`, `=<`). Tap only correct keywords for this course tech. Letting a decoy land is fine.
  - **Wrong tap:** a decoy tap costs points, cracks the floor like a landed word, and locks input for 0.4 s.
  - **Density and speed:** more words on screen (4–7) and faster falls than Type mode, with decoys that look more alike at higher tiers (one-letter swaps at tier 4–5).
  - **Score:** `performance = clamp((validCleared − 1.0 × wrongTaps) / validSpawned, 0, 1) × 0.9 + 0.1 × (1 − decoyTapRate)`.
  - **Parity target:** with the simulator's "average player" assumptions, both modes land the same expected grade distribution. Tune Word Catch spawn and decoy params, never the grade bands. Per-mode best scores are tracked separately.
  - Decoy generation is a pure, tested helper in `codeVocabulary.ts` (typo rules + cross-tech pool, never accidentally producing a valid keyword of the current tech).
- Unlockable variants: **Polyglot Pack** (words from all techs), **Downpour** (faster, denser, +25% payoff).

## Spot the Bug `[live]`

*Job Task + Final Project pools.* A screen full of identical, gently drifting code icons (green ✓ checkmarks, `{}` braces, file icons, parens, git branches, terminal prompts, operators, tags, punctuation). Exactly **one** is the bug: a near-lookalike that differs clearly in shape (not just colour). Tap it. Each found bug starts a new, harder round within the session timer (15 s): bigger crowd, faster drift, subtler differences, and from round 4 the icons scatter or overlap. A wrong tap costs 1 s.

- `performance = clamp(bugsFound / targetForDifficulty, 0, 1)`; target scales from 5 (difficulty 1) to 8 (difficulty 5), with base crowd 9–20 and drift speed 0.07–0.15 board/s.
- Icon sets are original SVGs that use theme tokens and are readable without relying on colour alone.
- Lifetime counter `bugsSpotted` is written to `achievements.counters.bugsSpotted`.

## Commit Match `[live]`

*Job Task + Final Project pools.* Memory-speed matching: a card with a code symbol (a language logo glyph, an operator like `=>`, a bracket pair, a git icon) appears in the centre. From the second card on, **swipe right** (or →) if it is the same as the *previous* card, **left** (or ←) if not. Cards come as fast as the player answers, for 20 s. Correct answers build a combo multiplier on score. Wrong answers break it with a short shake.

- Symbols for Final Projects come from the course tech's vocabulary. Job Tasks use general dev symbols.
- Higher difficulty adds near-miss lookalikes (`=>` vs `->`, `{}` vs `[]`).
- `performance = clamp(score / targetScore, 0, 1)` where score = Σ correct × combo; target by difficulty.
- Keyboard: ←/→. Mouse: buttons under the card. Touch: swipe or the buttons.

## Keyword Guess `[live]`

*Final Project pool.* A guess-the-word puzzle with an original look: the hidden answer is a 4–6 letter keyword from the course tech (`ASYNC`, `SCOPE`, `MERGE`, `QUERY`, `CLASS`…). The player has **5 guesses**. Each guess must be a word from that tech's vocabulary list (a guess outside it is rejected with a shake and doesn't cost a try). Letters are marked: right letter in the right place, right letter in the wrong place, letter not in the word. The marks use the theme's success/warning/muted tokens plus shape markers so they don't rely on colour.

- **Round cap 60 s** (exception to the 10–20 s rule), `payoffMultiplier` ×1.5.
- `performance`: solved in 1–2 guesses = 1.0, 3 = 0.85, 4 = 0.7, 5 = 0.55, unsolved = 0.2 (it still teaches the word). The final 10 s add a slight time pressure: solving with < 5 s left −0.05.
- Word lists per tech in `codeVocabulary.ts` (answers ⊂ valid guesses). An on-screen keyboard is always shown (mobile-first); a physical keyboard also works.

## Deploy Mash `[live]`

*Job Task pool.* A "Deploy" bar and a big button. Tap as fast as possible for **8 s** (10 s at difficulty 3); each tap pushes the bar, which drains slowly. The deploy happens at the bar's end, with a ship-it animation. Taps per second set the score.

- `performance = clamp(peakBarProgress / targetForDifficulty, 0, 1)` (target tuned so ~7 taps/s ≈ A).
- **Assist (required):** with Extended time on, *or* a dedicated "Tap assist" setting, holding the button auto-taps at a fixed rate that caps the grade at B. Mashing must never be the only path for players with motor limitations.
- Anti-autoclicker sanity: taps faster than ~25/s are capped.

## Proposed soft-skill contexts (owner review)

The owner asked for **soft-skill minigames** for **job interviews** and **promotion reviews**, because the launch set is bug/code flavoured. Proposal (not scheduled; tracked in a `needs-info` issue until the owner picks concepts):

- **Contexts:** optional minigame when applying for a job (± up to 10 percentage points of hire chance by grade) and on Request Promotion (± up to 10 points of approval). Same optional, graded, Focus-costed pattern; F grades subtract points.
- **Concept A, Read the Room:** a stakeholder message pops up with tone cues; pick the best of 3 replies before the timer runs out; several messages in a row.
- **Concept B, Elevator Pitch:** a reuse of the Precision Bar mechanic; hit the beats of your pitch (intro, impact, ask) as the marker passes.
- **Concept C, Name & Face:** memorise the interview panel (avatar + name + role) for 5 s, then answer quick "who said / who is" prompts.
- **Decompress:** the backlog Hold & Release could become a calm "breathing" variant that boosts the Focus gained. Owner to confirm.

## Post-launch backlog

Precision Bar, Hold & Release, Whack-a-Bug (as a Bug Squash variant or its own game). They are tracked in one backlog issue. Each one is specified only enough to keep the idea; the mechanics above in the roster are the owner's intent.

## Analytics we keep (run + meta state)

Per run: rounds played, grade counts, best streak, rounds per minigame, which feed the Scorecard and achievements. Meta: lifetime rounds, best score per minigame and variant, unlocked variants, lifetime counters (bugs squashed, words cleared, keywords guessed). These fields are reserved in [schema v2](07-tech-and-quality.md#persistence-schema-v2).
