import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import {
  BriefcaseBusiness,
  FastForward,
  GraduationCap,
  House,
  ShoppingCart,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";
import { useReducedMotion } from "../motion/useReducedMotion";
import { useFabState } from "../../week/useWeekGates";
import type { FabBlockReason } from "../../week/fabState";
import { FAST_ADVANCE_HOLD_MS } from "../../week/weekPresentation";
import { runAdvanceWeek, skipWeekSequence } from "../../week/weekSequence";

const NAV_ITEMS = [
  { to: "/", label: "home", icon: House },
  { to: "/job", label: "job", icon: BriefcaseBusiness },
  {
    to: "/courses",
    label: "courses",
    icon: GraduationCap,
    wrapperClass: "ml-auto", // makes room for the central button
  },
  { to: "/shop", label: "shop", icon: ShoppingCart },
];

/** A full turn per advance, so the icon spins and always ends pointing forward. */
const SPIN_DEGREES = 360;
const SPIN_SECONDS = 0.15;
const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;
/** The active pill glides to its new tab in this long (reduced motion: no glide). */
const INDICATOR_SECONDS = 0.28;

/** Copy for each reason the FAB refuses to advance. */
const FAB_REASON_KEYS: Record<FabBlockReason, string> = {
  runEnded: "common:navigation.fab.reason.runEnded",
  scorecard: "common:navigation.fab.reason.scorecard",
  weekWarning: "common:navigation.fab.reason.weekWarning",
  randomEvent: "events:events.resolveRequiredHint",
  conversionOffer: "common:navigation.fab.reason.conversionOffer",
  perkDraft: "common:navigation.fab.reason.perkDraft",
};

const NavItem = ({
  to,
  label,
  icon: Icon,
  wrapperClass = "",
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  wrapperClass?: string;
}) => {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();

  return (
    <li className={wrapperClass}>
      <Link
        to={to}
        data-tour={`nav-${label}`}
        className="relative isolate flex min-w-[7ch] flex-col items-center rounded-2xl px-2 py-1"
      >
        {({ isActive }) => (
          <>
            <AnimatePresence initial={false}>
              {isActive && (
                // One pill per active tab, shared by layoutId, so it glides between tabs.
                <motion.span
                  key="indicator"
                  layoutId="nav-active-indicator"
                  aria-hidden="true"
                  className="bg-accent/15 absolute inset-0 -z-10 rounded-2xl"
                  transition={{
                    duration: reduceMotion ? 0 : INDICATOR_SECONDS,
                    ease: EASE_OUT,
                  }}
                />
              )}
            </AnimatePresence>
            <span
              className={`flex flex-col items-center transition-colors ${
                isActive ? "text-accent" : ""
              }`}
            >
              <Icon className="h-6 w-6" />
              <span>{t(`navigation.${label}`)}</span>
            </span>
          </>
        )}
      </Link>
    </li>
  );
};

/** Typing fields keep their own keys, so Shift+Enter in them does nothing special. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

const NavBar = () => {
  const { t } = useTranslation(["common", "events"]);
  const fab = useFabState();
  const reduceMotion = useReducedMotion();
  const reasonId = useId();
  const [spinCount, setSpinCount] = useState(0);

  // Pointer hold: 600 ms fast-advances; a short press runs the normal sequence.
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdFired = useRef(false);
  const skipNextClick = useRef(false);

  const clearHold = () => {
    if (holdTimer.current !== null) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  useEffect(
    () => () => {
      if (holdTimer.current !== null) clearTimeout(holdTimer.current);
    },
    [],
  );

  // Shift+Enter fast-advances from anywhere, as long as no field has focus and
  // no decision is on screen. A press that does nothing is left alone.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || !event.shiftKey || event.repeat) return;
      if (isTypingTarget(event.target)) return;
      const outcome = runAdvanceWeek({ fast: true });
      if (outcome !== "blocked") event.preventDefault();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const isDisabled = fab.kind === "disabled";
  const reasonText =
    fab.kind === "disabled"
      ? t(FAB_REASON_KEYS[fab.reason])
      : null;
  const advanceWeekLabel = t("common:navigation.advanceWeek");
  const ariaLabel =
    fab.kind === "badge"
      ? `${advanceWeekLabel}. ${t("common:navigation.fab.unspentAria", {
          count: fab.unspentEnergy,
        })}`
      : advanceWeekLabel;
  const title =
    reasonText ?? `${advanceWeekLabel}. ${t("common:navigation.fastAdvanceHint")}`;

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    holdFired.current = false;
    skipNextClick.current = false;
    // Hold the press on this button, so the release still lands here.
    event.currentTarget.setPointerCapture?.(event.pointerId);

    // A tap during the sequence is a skip, never a second week.
    if (useGameStore.getState().weekPresentation.stage === "animating") {
      skipWeekSequence();
      skipNextClick.current = true;
      return;
    }

    clearHold();
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      holdFired.current = true;
      runAdvanceWeek({ fast: true });
    }, FAST_ADVANCE_HOLD_MS);
  };

  const handlePointerEnd = () => {
    clearHold();
  };

  const handleClick = () => {
    if (skipNextClick.current || holdFired.current) {
      skipNextClick.current = false;
      holdFired.current = false;
      return;
    }
    const outcome = runAdvanceWeek();
    if (outcome === "advanced") setSpinCount((count) => count + 1);
  };

  return (
    <nav className="ui-nav fixed right-0 bottom-0 left-0 z-30 p-3">
      <ul className="relative mx-auto flex max-w-3xl items-center gap-1 text-sm">
        {NAV_ITEMS.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
        <button
          className={`ui-fab absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center justify-center rounded-full p-3 transition-all select-none ${
            isDisabled
              ? "cursor-not-allowed"
              : "cursor-pointer hover:brightness-110 active:scale-95"
          }`}
          type="button"
          disabled={isDisabled}
          data-tour="advance-week"
          aria-busy={fab.kind === "advancing"}
          aria-label={ariaLabel}
          aria-describedby={reasonText ? reasonId : undefined}
          title={title}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onContextMenu={(event) => event.preventDefault()}
          onClick={handleClick}
        >
          {fab.kind === "badge" && (
            <span
              aria-hidden="true"
              className="bg-xp text-background pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap shadow-sm"
            >
              {t("common:navigation.fab.unspentBadge", {
                count: fab.unspentEnergy,
              })}
            </span>
          )}
          <motion.span
            className="flex"
            animate={{ rotate: spinCount * SPIN_DEGREES }}
            transition={{
              duration: reduceMotion ? 0 : SPIN_SECONDS,
              ease: EASE_OUT,
            }}
          >
            <FastForward className="relative left-[1px] h-9 w-9" />
          </motion.span>
        </button>
        {!isDisabled && (
          <span
            aria-hidden="true"
            className="text-text-muted pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 text-[11px] font-medium whitespace-nowrap"
          >
            {t("common:navigation.fab.holdFastHint", {
              defaultValue: "Hold: fast",
            })}
          </span>
        )}
      </ul>
      {reasonText && (
        <span id={reasonId} className="sr-only">
          {reasonText}
        </span>
      )}
    </nav>
  );
};

export default NavBar;
