import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import {
  BriefcaseBusiness,
  FastForward,
  GraduationCap,
  House,
  ShoppingCart,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { THEMES } from "../../data/themes";
import { useGameStore } from "../../store/useGameStore";
import { useReducedMotion } from "../motion/useReducedMotion";
import { useAdvanceBlocked } from "../../week/useWeekGates";
import {
  FAST_ADVANCE_HOLD_MS,
} from "../../week/weekPresentation";
import {
  runAdvanceWeek,
  skipWeekSequence,
} from "../../week/weekSequence";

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

/** A half turn per advance, so the icon reads as a spin each week. */
const SPIN_DEGREES = 180;
const SPIN_SECONDS = 0.15;
const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;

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
  const { theme } = useGameStore();
  const colors = THEMES[theme].colors;

  return (
    <li className={wrapperClass}>
      <Link
        to={to}
        activeProps={{ style: { color: colors.accent } }}
        className="flex min-w-[7ch] flex-col items-center transition-colors"
      >
        <Icon className="h-6 w-6" />
        <span>{t(`navigation.${label}`)}</span>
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
  const hasPendingEvent = useGameStore(
    (state) => state.randomEvents.pendingEvent !== null,
  );
  const isAdvanceDisabled = useAdvanceBlocked();
  const reduceMotion = useReducedMotion();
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

  const advanceWeekLabel = hasPendingEvent
    ? t("events:events.resolveRequiredHint")
    : t("common:navigation.advanceWeek");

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
            isAdvanceDisabled
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:brightness-110 active:scale-95"
          }`}
          type="button"
          disabled={isAdvanceDisabled}
          aria-disabled={isAdvanceDisabled}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onContextMenu={(event) => event.preventDefault()}
          onClick={handleClick}
          aria-label={advanceWeekLabel}
          title={`${advanceWeekLabel}. ${t("common:navigation.fastAdvanceHint")}`}
        >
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
      </ul>
    </nav>
  );
};

export default NavBar;
