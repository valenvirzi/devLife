import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { useGameStore } from "../../store/useGameStore";
import { getXpForNextLevel } from "../../gameEngine/xpFormulas";
import { calculateWeeklyExpenses } from "../../gameEngine/advanceWeek";
import {
  getEffectiveJobFocusStress,
  getEffectiveWeeklySalary,
} from "../../gameEngine/perks";
import ProgressBar from "../ProgressBar";
import ToggleIndexLink from "./ToggleIndexLink";
import {
  Brain,
  CalendarClock,
  ChevronRight,
  Settings2,
  Zap,
} from "lucide-react";
import WeekNumber from "../week/WeekNumber";
import { useTranslation } from "react-i18next";
import MainStatHeader from "./MainStatHeader";
import CompactHeaderRow from "./CompactHeaderRow";
import PendingUpgradeBadge from "./PendingUpgradeBadge";
import { useCompactHeader } from "./useCompactHeader";
import { formatCash, nextTesterTap, type TesterTapState } from "./headerBehavior";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import { useReducedMotion } from "../motion/useReducedMotion";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";
import { useFeedbackAnchorRef } from "../../feedback/useFeedbackAnchor";

const Header = () => {
  const { t } = useTranslation(["common", "perks", "errors"]);
  const {
    player,
    currentWeek,
    currentJob,
    activeModifiers,
    openPerkDraftModal,
    unlockAllThemes,
    weekPresentation,
    setWeekPresentation,
  } = useGameStore();
  const compact = useCompactHeader();
  const reduceMotion = useReducedMotion();
  // While the Advance Week sequence runs, the header keeps the values from
  // before the advance until the reveal (GDD 05 · Week transition).
  const holdingPrevious =
    weekPresentation.stage === "animating" && !weekPresentation.revealed
      ? weekPresentation.from
      : null;
  const shownWeek = holdingPrevious?.week ?? currentWeek;
  const shownMoney = holdingPrevious?.money ?? player.money;
  const shownEnergy = holdingPrevious?.energy ?? player.currentEnergy;
  const shownFocus = holdingPrevious?.focus ?? player.currentFocus;
  const instant = weekPresentation.instant;
  // The instant flag only needs to last through one render: clear it after the
  // children have jumped (their effects run before this one).
  useEffect(() => {
    if (instant) setWeekPresentation({ instant: false });
  }, [instant, setWeekPresentation]);
  const testerTapRef = useRef<TesterTapState>({ count: 0, last: 0 });
  const xpAnchorRef = useFeedbackAnchorRef<HTMLSpanElement>(FEEDBACK_ANCHORS.xp);
  const moneyAnchorRef = useFeedbackAnchorRef<HTMLDivElement>(FEEDBACK_ANCHORS.money);

  const totalWeeklyExpenses = calculateWeeklyExpenses(player);
  const weeklySalary = getEffectiveWeeklySalary(player, currentJob);
  const jobFocusStress = getEffectiveJobFocusStress(
    player,
    currentJob,
    activeModifiers,
  );
  const xpForNextLevel = getXpForNextLevel(player.level);

  // TEMPORARY tester shortcut: 4 rapid taps on the settings button unlock every
  // theme. The rule lives in headerBehavior.ts; both header modes use this handler.
  const handleSettingsTap = () => {
    const result = nextTesterTap(testerTapRef.current, Date.now());
    testerTapRef.current = result.next;
    if (result.unlock) unlockAllThemes();
    return result.suppressNavigation;
  };

  const handleOpenPerks = () => openPerkDraftModal();

  const mainStats = [
    {
      title: "stats.energy",
      current: shownEnergy,
      max: player.energyMax,
      recovery: player.energyRecovery,
      stress: 0,
      anchorId: FEEDBACK_ANCHORS.energy,
      border: "border-energy-stat",
      bg: "bg-energy-stat",
      text: "text-energy-stat",
      icon: Zap,
    },
    {
      title: "stats.focus",
      current: shownFocus,
      max: player.focusMax,
      recovery: player.focusRecovery,
      stress: jobFocusStress,
      anchorId: FEEDBACK_ANCHORS.focus,
      border: "border-focus-stat",
      bg: "bg-focus-stat",
      text: "text-focus-stat",
      icon: Brain,
    },
  ];

  return (
    <header
      className={`ui-header sticky top-0 z-20 flex flex-col ${compact ? "" : "gap-2 pt-4"}`}
    >
      <motion.div
        key={compact ? "compact" : "full"}
        className={compact ? "" : "flex flex-col gap-2"}
        initial={reduceMotion ? false : { opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
      >
        {compact ? (
          <CompactHeaderRow
            level={player.level}
            currentXp={player.currentXp}
            xpForNextLevel={xpForNextLevel}
            money={shownMoney}
            week={shownWeek}
            energy={{ current: shownEnergy, max: player.energyMax }}
            focus={{ current: shownFocus, max: player.focusMax }}
            pendingUpgrades={player.pendingUpgrades}
            instant={instant}
            onSettingsTap={handleSettingsTap}
            onOpenPerks={handleOpenPerks}
          />
        ) : (
          <>
            <section className="flex items-stretch justify-between px-5">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <ToggleIndexLink
                    pathTo="/settings"
                    className="self-center"
                    ariaLabel={t("settings.settings")}
                    onTap={handleSettingsTap}
                  >
                    <Settings2 className="h-6 w-6" />
                  </ToggleIndexLink>
                  <ToggleIndexLink
                    pathTo="/player"
                    className="flex items-center hover:cursor-pointer"
                  >
                    <h1 className="text-xl font-bold tracking-tight">
                      {player.name}
                    </h1>
                    <ChevronRight strokeWidth={3} className="h-5 w-5" />
                  </ToggleIndexLink>
                  {player.pendingUpgrades > 0 && (
                    <PendingUpgradeBadge
                      count={player.pendingUpgrades}
                      onOpen={handleOpenPerks}
                    />
                  )}
                </div>

                <div className="text-xp flex items-center justify-between gap-2 text-sm font-semibold">
                  <span>
                    {t("common.lv")}.<AnimatedNumber value={player.level} />
                  </span>
                  <span>
                    XP <span ref={xpAnchorRef}><AnimatedNumber value={player.currentXp} /></span>
                    <span className="text-xp">/{xpForNextLevel}</span>
                  </span>
                </div>
                <ProgressBar
                  color="bg-xp"
                  height="h-3"
                  current={player.currentXp}
                  max={xpForNextLevel}
                />
              </div>

              <div className="flex flex-col items-end justify-around">
                <div
                  ref={moneyAnchorRef}
                  className={`flex items-center gap-1 text-right text-xl font-bold ${
                    player.money < 0 ? "text-error" : "text-money"
                  }`}
                >
                  <AnimatedNumber
                    value={shownMoney}
                    instant={instant}
                    formatter={formatCash}
                  />
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium">
                  {weeklySalary > 0 && (
                    <span className="text-money">+${weeklySalary}</span>
                  )}
                  <span className="text-error">
                    -${totalWeeklyExpenses}/{t("common.weekShort")}
                  </span>
                </div>
                <div className="text-text-muted flex items-center gap-1 text-sm">
                  <CalendarClock className="h-4 w-4" />
                  <span>
                    {t("common.week")}{" "}
                    <WeekNumber value={shownWeek} instant={instant} />
                  </span>
                </div>
              </div>
            </section>
            <hr className="border-border" />
            <section className="flex flex-col items-stretch gap-2">
              {mainStats.map((stat) => (
                <div className="flex flex-col gap-2" key={stat.title}>
                  <MainStatHeader
                    border={stat.border}
                    bg={stat.bg}
                    text={stat.text}
                    icon={stat.icon}
                    current={stat.current}
                    max={stat.max}
                    recovery={stat.recovery}
                    stress={stat.stress}
                    anchorId={stat.anchorId}
                    instant={instant}
                  />
                  <hr className="border-border" />
                </div>
              ))}
            </section>
          </>
        )}
      </motion.div>
    </header>
  );
};

export default Header;
