import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import {
  BriefcaseBusiness,
  FastForward,
  GraduationCap,
  House,
  ShoppingCart,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { THEMES } from "../../data/themes";
import { useGameStore } from "../../store/useGameStore";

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

const NavBar = () => {
  const { t } = useTranslation(["common", "events"]);
  const advanceWeek = useGameStore((state) => state.advanceWeek);
  const hasPendingEvent = useGameStore(
    (state) => state.randomEvents.pendingEvent !== null,
  );
  const hasActiveScorecard = useGameStore(
    (state) => state.activeScorecard !== null,
  );
  const runStatus = useGameStore((state) => state.runStatus);

  const isAdvanceDisabled =
    hasPendingEvent || hasActiveScorecard || runStatus !== "active";

  const advanceWeekLabel = hasPendingEvent
    ? t("events:events.resolveRequiredHint")
    : t("common:navigation.advanceWeek");

  return (
    <nav className="bg-background border-border text-text fixed right-0 bottom-0 left-0 z-30 border-t p-3">
      <ul className="relative flex items-center gap-1 text-sm">
        {NAV_ITEMS.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
        <button
          className={`bg-button text-button-text absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center justify-center rounded-full p-3 transition-all ${
            isAdvanceDisabled
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:brightness-110 active:scale-95"
          }`}
          type="button"
          disabled={isAdvanceDisabled}
          aria-disabled={isAdvanceDisabled}
          onClick={() => advanceWeek()}
          aria-label={advanceWeekLabel}
          title={advanceWeekLabel}
        >
          <FastForward className="relative left-[1px] h-9 w-9" />
        </button>
      </ul>
    </nav>
  );
};

export default NavBar;
