# 05 · Feedback & juice

Pillar 2: **feel every number.** Today the game has no animations (zero `@keyframes` in `index.css`), ~50 toast call sites that build strings by hand, and no sound. This section replaces that with one feedback layer and a clear hierarchy of how loud each moment is.

Decision record: [ADR-0006](../adr/0006-feedback-event-layer.md).

## Feedback layer (architecture)

```
store action ──► engine result ──► emitFeedback(FeedbackEvent[]) ──► subscribers
                                                                    ├─ Notifications (pills)
                                                                    ├─ Floaters (anchored "+12⚡")
                                                                    ├─ Celebrations (overlays)
                                                                    ├─ Sound (SFX map)
                                                                    └─ Haptics
```

- `FeedbackEvent` is a typed union: `statDelta {stat, amount, anchor?}`, `moneyDelta`, `xpGain`, `levelUp`, `crit`, `taskComplete`, `taskClaimed`, `courseComplete`, `purchase`, `sale`, `consume`, `jobOffer`, `jobRejected`, `hired`, `promoted`, `fired`, `perkChosen`, `themeUnlocked`, `achievementUnlocked`, `minigameResult`, `weekAdvanced`, `warning {code}`, `runEnded {outcome}`, `error {code}`.
- **Store actions emit events.** Components stop calling `toast.*` directly. A component may still emit a UI-only event (e.g. a copy confirmation).
- Each subscriber maps events to its own output in one table (`feedbackMap.ts`), so changing how a moment feels is a one-place edit.
- Anchors: components register DOM anchors (`useFeedbackAnchor("energy-bar")`) so floaters spawn where the number lives.
- `prefers-reduced-motion` *or* the in-game "Reduce motion" setting: motion subscribers degrade to fades or no-ops. Sound and haptics have their own settings.

## Notifications (toast redesign)

**Problems today:** bottom-right 288 px stack that crowds the FAB on phones, plain text, hand-concatenated reward strings ("Rewards claimed (+45 XP, +1 Soft Skills)"), no enter/exit motion, no queue limit or dedupe, no pause, no `aria-live`, and error toasts for things the UI should have prevented.

**New design: Notification pills**

- **Placement:** top-centre, just under the sticky header, full width minus 16 px on mobile, max 420 px on desktop. Never covers the nav or the FAB.
- **Anatomy:** leading icon in a tinted circle · title (one line) · optional **stat chips** row (`+45 XP` `+1 Soft` `−20⚡`, coloured by stat token) · optional action button ("View", "Undo" for a sale within 5 s) · thin countdown line.
- **Variants:** `success`, `info`, `warning`, `danger`, and **`reward`** (XP/gold token, subtle shimmer sweep once).
- **Stacking:** max 3 visible. Older ones compress into a stacked deck behind (Sonner-style), and tapping the deck expands it. Identical title+variant within 2 s merges into one with a `×2` counter.
- **Timing:** info 3 s, success 3.5 s, reward 4 s, warning 6 s, danger stays until dismissed. Pause on hover, press or focus. Swipe up or sideways dismisses.
- **Motion:** enter slide-down 8 px + fade (`--dur-base`, `--ease-out`), exit fade + scale 0.96 (`--dur-fast`). Reduced motion: fade only.
- **A11y:** container `role="region" aria-label="Notifications"`; polite live region for info/success/reward, assertive for danger.
- **API:** `notify({variant, title, chips?, action?, dedupeKey?, durationMs?})`. The old `toast.*` helpers become thin shims during migration, then are removed.
  The old `toast.*` helpers and `ToastContainer` are removed (#28).

**Implementation decisions (#28, the design as built):**

- **Chips carry every number.** Titles never embed rewards. A chip is `xp`, `money`, `energy`, `focus`, `progress` (Lucky Break bonus) or `skill`, and it is formatted `+45 XP`, `−$340`, `+1 Soft Skills`.
- **Variant map.** `reward`: task claimed, course completed, Lucky Break, perk chosen, theme unlocked. `danger`: every game error. `warning`: rejected application, promotion denied, `warning` events. `info`: task completed, offer declined. `success`: everything else that had a toast.
- **Skill gains** dedupe per skill (`dedupeKey: skill:<key>`), not by title, so a claim that gains two skills keeps both chips.
- **Sale Undo.** The sale pill has a 5 s window (`durationMs` override) and an Undo action. Undo re-buys the item at its refund price, so the money nets to zero, and it restores the one-time Focus penalty of a Lifestyle downgrade (capped at Max Focus). It is implemented as an engine transition (`undoSellShopItem`), not a state snapshot. Hover or focus pause can keep the pill, and so the Undo, visible past 5 s.
- **Deck.** Collapsed: the newest pill is in front with two layers behind. Tap a layer to expand. Expanded: all pills in a scrollable list with "Show less". The 3-visible cap is enforced by `selectVisibleNotifications`.
- **Placement.** Under the sticky header, measured live (`ResizeObserver`) with an 8 px gap. Full width minus 8 px each side on mobile, max 420 px on desktop. Checked at 375 px and 1280 px: no overlap with the header, NavBar or FAB.
- **Surfaces.** Pills are opaque (background colour under the surface tint), because Liquid Glass's translucent surface would otherwise show the page through the pill.
- **Reduced motion.** Enter and exit fade only; the reward shimmer is off. The countdown line keeps running because it is a timer readout, not decoration.
- **Live regions.** A polite `role="status"` for info, success, warning and reward; an assertive `role="alert"` for danger. Each announces the title and then its chips.
- **Pause.** Pointer enter or press, and focus, pause the countdown. Leaving or blurring resumes it. A swipe sideways or up dismisses the pill.

**Prevent instead of scold:** buttons that would fail render **disabled-with-reason**: "Work · needs 12⚡", "Buy · $340 short". The error toast then only covers truly unexpected failures.

## Micro-feedback (tier 0)

- **Floaters:** "+12⚡" / "−5🧠" / "+$150" rise 24 px and fade over 700 ms from the anchor. Multiple floaters stagger 60 ms.
- **Bars:** every ProgressBar tweens width (`--dur-slow`) and flashes its fill brighter on gain. A loss shows a "ghost" segment that drains after 300 ms (fighting-game style health bar).
- **Numbers:** money, XP, level, week and stat values use an `AnimatedNumber` (count up/down over ≤ 600 ms, tabular figures).
- **Buttons:** press scale 0.97, release spring. Primary actions get a 1-frame highlight pulse on success.
- **Work Session:** the progress bar fills with a sweep. A crit adds a "CRIT ×2" stamp with a small shake (respecting reduced motion). Completion turns the card success-tinted and the Claim button pops in.

**Implementation decisions (#29, the design as built):**

- **Anchors** (`FEEDBACK_ANCHORS`): `header-energy` and `header-focus` (the header bars), `header-money` (cash balance), `header-xp` (the XP readout), `current-job-task` and `course-final-project` (the progress block of each work card). Components register them with `useFeedbackAnchor`.
- **Floater table** (`floaterMap.ts`): Energy and Focus deltas, cash from purchases, sales and item refunds, the Focus cost of a rejection, Decompress on both stats, XP from claims, course completion and random events, level-ups (`Lv. N`), progress gained per work action, and crits. Consume and week-advance events float nothing here: consume is already covered by its stat deltas.
- **Glyphs:** icons are Lucide icons in stat colours, not emoji. The sign carries direction (`+12`, `−$340`). Money uses the same `−` minus as the notification chips.
- **Crit stamp:** a `stamp` floater, "CRIT ×2", anchored on the work card. It slams in from 1.5× and shakes for 300 ms. Reduced motion keeps only the fade.
- **Stagger and cap:** floaters on one anchor start 60 ms apart; at most 12 are live, and the oldest are dropped first.
- **Layer:** a fixed, `pointer-events: none`, `aria-hidden` portal. It reads anchor positions once before paint and never changes page layout.
- **Prevent instead of scold:** Work, Crunch, Claim, Buy, Enroll and Decompress show their blocked reason as the button label, in both languages: "Needs 12 Energy", "Buy · $340 short", "Locked · finish the previous tier", "Focus is already full". Their preventable error codes (`PREVENTABLE_ERROR_CODES`) no longer raise a notification. Any other error still shows as danger.
- **Apply** has no Energy or money precondition in the engine. Its only blocked states (already applied, rejected, declined) already show as the button label, so it gets press feedback only.
- **Highlight pulse:** a one-shot white flash on success. It lasts 120 ms (`--dur-fast`), not one frame: a single frame is too brief to see. Reduced motion turns it off.
- **Bars** were already tweened, with gain flash and loss ghost, by the motion foundation (#19); no change was needed.
- **Numbers:** `AnimatedNumber` now counts from the value on screen when a new value interrupts it, so there are no jumps. Header Energy and Focus values, and task and project progress, now count too.

## Reward ladder

How loud a moment is depends on how rare and important it is. Never escalate routine actions.

| Tier | Moments | Treatment |
| --- | --- | --- |
| 0 · Micro | Work Session, consumable, decompress, bookmark | Floaters, bar tweens, button feedback, soft tick SFX |
| 1 · Notify | Task claimed, item bought/sold, course enrolled, application rejected | Notification pill with chips |
| 2 · Banner | Level up, course completed, crit, offer received, streak milestone | Inline banner or glow on the source card + reward pill + SFX; XP bar bursts with particles on level up |
| 3 · Reveal | Hired, promoted, Conversion accepted, Perk Draft, theme unlocked, achievement unlocked | Centered overlay with backdrop dim, staged reveal (title → icon pop → details), confetti for hired/promoted, "Equip theme now" CTA for themes |
| 4 · Finale | Run victory / horizon | Scorecard: grade letter slams in, breakdown counts up row by row, confetti in theme colours, fanfare |
| — · Defeat | Burnout / Bankruptcy | Desaturate + slow fade, quiet sting, empathetic copy, the timeline of what happened. No confetti. |

**Perk Draft reveal:** the three cards deal in face-down, flip in sequence (120 ms stagger), and Rares get a rim glow. On pick, the chosen card flies to the Perks section/header badge while the others fall away.

**Implementation decisions (#31, the design as built):**

- **Reveal queue.** Tier 3 moments are FeedbackEvents. `celebrationMap.ts` turns them into `RevealInput`s, which go into a queue in `celebrationStore.ts`. `RevealOverlay` shows the head of the queue. It is reusable: P1 (Achievements) enqueues `achievementUnlocked` reveals the same way. `hired`, `promoted` (conversions included) and `themeUnlocked` are reveals now, so they no longer raise a notification pill.
- **Staging.** The overlay is built on `Modal` (focus trap, Escape, backdrop). The title shows at once, the icon pops at 160 ms, and the details and actions appear at 420 ms. A click or tap during the stages skips to the end. The close button and Escape dismiss. Reveals wait while a Career Scorecard is open, so the finale comes first.
- **Confetti.** 36 pieces in the theme colour tokens, so they follow the active theme. Used for hired, promoted and the Scorecard finale only.
- **Theme reveal.** "Equip now" (primary) calls `setTheme`, and "Later" dismisses. No confetti.
- **Level-up burst.** Fourteen particles spill from the `header-xp` anchor. `levelUp` now fires from every path that can level the player: task claims, course completion and Random Events. Before this, only task claims emitted it.
- **Perk Draft.** Cards deal in face-down, 120 ms apart (300 ms each), then flip (450 ms). A Rare's rim glows once after its flip and settles at 35%. A pick sends a chip to the header badge (`header-perks` anchor, registered by callback ref because the badge is conditional). The other cards fall away, and the pick commits after 340 ms so the modal stays up for the animation.
- **Scorecard finale.** The grade slams in (spring from 2.4×). The rows then fade up 80 ms apart, and each number counts up as its row lands. Victory and the 520-Week horizon get themed confetti. Burnout and Bankruptcy desaturate over 1.6 s and get no confetti.
- **Reduced motion.** Fades only. No confetti, flips, particles, flights, slams or count-ups (values show at once).
- **Not in #31:** the Defeat timeline of what happened (copy and layout were not in this slice), the quiet defeat sting (#32, sound) and the achievement reveal wiring (#37).

## Week transition [live]

Press Advance:

1. FAB spins 180°, haptic tick, "whoosh" SFX (0–150 ms).
2. Header week number flips (card-flip, 200 ms). Money counts from old to new. Energy and Focus bars tween, with floaters for salary, expenses and recovery.
3. Recap appears: routine weeks get a compact **Week report** card that slides under the header and auto-collapses after 4 s into a chip. Weeks with warnings get the modal (as today) with the alerts as stacked danger/warning cards and the cash breakdown as an animated mini waterfall (salary ↑, expenses ↓, net).
4. If a Random Event triggered, the event card deals in after the recap is dismissed.

Total for routine weeks ≤ 900 ms. Tap anywhere skips to the end state. Holding the FAB for 600 ms performs a **fast advance** (no animation) for power players.

**Implementation decisions (#30, the design as built):**

- **Timeline.** The spin runs on the FAB (150 ms). At **150 ms** the header switches to the new values: the week number flips (200 ms), money and the Energy and Focus bars tween, and the salary, expense and recovery floaters start (emitted as `moneyDelta` and `statDelta`, so the floater table places them). At **900 ms** the report or the warning modal appears. The header holds the pre-advance values until the reveal, so nothing jumps early.
- **Skip.** A tap anywhere during the sequence settles it at once. A tap on the FAB during the sequence is a skip, never a second week. Skipping does not replay the floaters.
- **Routine report.** The compact card slides under the header and collapses to a chip **4 s** after it settles. Tapping the chip re-opens the card for another 4 s. The chip's ✕ dismisses it. The card is not blocking.
- **Warning week.** The modal is stacked alert cards, the animated cash waterfall (income up, expenses and upkeep down, then the net), the Energy and Focus deltas, and the **recovery options**: Decompress, the owned consumables, and a link to the Shop to sell or downgrade (the link dismisses the recap). Escape and the close button dismiss it. Warnings always block.
- **Order.** Only one blocking modal shows at a time (`getActiveBlockingModal`): Career Scorecard → week warning → Random Event → Conversion Offer → Perk Draft. **Change from the previous build:** a Random Event used to show *before* a warning recap. It now waits for the warning to be dismissed. A routine report holds the Random Event and the Conversion Offer until it has settled (it does not have to be dismissed), and the Perk Draft is not held back, since the player opens it.
- **Advance gating.** The FAB (and Shift+Enter) is disabled while a warning, Random Event, Conversion Offer or Perk Draft is open, or while the run has ended. **New:** a pending Conversion Offer disables the FAB, as a Random Event already did.
- **Fast advance.** A hold of **600 ms** on the FAB, or **Shift+Enter** from the keyboard (documented in the FAB's tooltip and in this section), jumps straight to the end state: no spin, flip, tween, floaters or card animation. The routine result is the chip, and a warning still blocks. Shift+Enter does nothing while a text field has focus or a decision is on screen.
- **Reduced motion.** No spin, flip, tween or cash bar animation. The floaters keep the fade only.
- **Not in #30:** no haptic fires on the FAB hold or the sequence (haptics are #32).

Keyboard summary: **Enter** (or Space) on the FAB advances normally, **Shift+Enter** fast-advances, and any advance during the sequence skips it.

## Motion tokens

Defined in `index.css` next to the theme tokens (ADR-0004), consumed by Motion and CSS:

```
--dur-fast: 120ms; --dur-base: 200ms; --dur-slow: 360ms; --dur-celebrate: 900ms;
--ease-out: cubic-bezier(.2,.8,.2,1); --ease-spring: (Motion spring preset); --ease-snap: steps(3);
```

**Theme motion personality:** themes may override motion tokens. Neo-Brutalism uses snappy, hard offsets (`--ease-snap`, no fades). CRT Terminal adds a scanline flicker on reveals. Liquid Glass uses slow springs and blur-in. Neumorphism and Claymorphism use soft squash-and-stretch on press. Default and Light use the base set.

## Sound [live]

- **Procedural SFX** with the Web Audio API (synthesis recipes in `src/audio/sounds.ts`, played by `src/audio/synth.ts`): no asset files, no licensing. Around 18 sounds: tap, work tick, crit, task complete, coin in, coin out, purchase, level up, perk flip, perk pick, promotion fanfare, achievement chime, warning, danger, week whoosh, minigame squash, minigame key, defeat sting.
- Mapped from FeedbackEvents in one table (`src/audio/audioMap.ts`). Mute and SFX volume in Settings, stored in the schema v2 settings (`masterMuted`, `sfxVolume`).
- The audio context starts on the first user gesture. Volume defaults to 70%.
- **No background music in v1** (owner decision, 2026-12-15). Keep `musicVolume` reserved in settings for a post-launch track.

**Implementation decisions (#32, the design as built):**

- **Master volume is mute.** Schema v2 has no master-volume slot, and adding one needs a `PERSISTENCE_VERSION` bump. So "master" is the `masterMuted` switch, and the SFX slider (0–100) is the only volume control.
- **Gating.** Nothing plays before the first pointer, key or touch. Mute or zero volume silences everything. Settings changes apply to the next event, and previews respect the same gate.
- **Cooldown.** The same sound never plays twice within 40 ms, so a batch of minigame hits doesn't stack.
- **Routine events stay silent**: XP, stat deltas, skill gains, name changes and reset. A preventable error (a disabled button) is silent, and any other error plays the danger sound.
- **Minigames.** Squash and spot-the-bug hits play the minigame squash. Deploy taps and matches play the minigame key. Deploy ship plays task complete. Wrong taps, mismatches, decoys and escapes play the warning. A round graded S or A plays task complete, B or C plays the work tick, and F plays the warning.
- **Perk flip** plays once per perk draft deal or reroll (`perkDraftDealt`), not once per card flip.
- **Defeat** (burnout, bankruptcy) plays the quiet defeat sting. Victory and the 520-Week horizon play the promotion fanfare.
- **Previews.** Settings has a "Test sound" button. A dev-only list (`import.meta.env.DEV`) plays each of the 18 sounds.

## Haptics [live]

`navigator.vibrate` where supported (Android Chrome; iOS Safari ignores it, which is fine). Patterns: tick 8 ms (work, squash), success [12, 40, 12], warning [30, 60, 30], celebration [20, 30, 20, 30, 60]. Mapping in `src/haptics/patterns.ts`. The setting is on by default.

**Implementation decisions (#32, the design as built):**

- **"Off on desktop" is a capability gate, not a default.** The `haptics` flag stays `true` in every save. Where `navigator.vibrate` is missing (desktop, iOS Safari), nothing fires and the Settings toggle is disabled with a hint. The Settings "Test vibration" button appears only where vibration is supported.
- **Defeat** uses the warning pattern, not celebration. The GDD names the defeat sting but gives no vibration for it.
- **No console errors** on unsupported browsers: `vibrate()` returns `false` instead of throwing.
