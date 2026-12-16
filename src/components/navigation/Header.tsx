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
  ArrowBigUpDash,
  Brain,
  CalendarClock,
  ChevronRight,
  Settings2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import WeekNumber from "../week/WeekNumber";
import StorageWarning from "./StorageWarning";
import { useTranslation } from "react-i18next";
import MainStatHeader from "./MainStatHeader";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";
import { useFeedbackAnchor } from "../../feedback/useFeedbackAnchor";
import { registerFeedbackAnchor } from "../../feedback/feedbackAnchors";

const Header = () => {
  const { t } = useTranslation(["common", "perks", "errors"]);
  const [showAlert, setShowAlert] = useState<boolean>(false);
  const {
    player,
    currentWeek,
    currentJob,
    activeModifiers,
    hasReadStorageWarning,
    setHasReadStorageWarning,
    openPerkDraftModal,
    unlockAllThemes,
    weekPresentation,
    setWeekPresentation,
  } = useGameStore();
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
  const settingsTapsRef = useRef({ count: 0, last: 0 });
  const xpAnchorRef = useFeedbackAnchor<HTMLSpanElement>(FEEDBACK_ANCHORS.xp);
  const moneyAnchorRef = useFeedbackAnchor<HTMLDivElement>(FEEDBACK_ANCHORS.money);
  // The badge is conditional, so register it by callback ref: the anchor
  // appears with the badge and goes away with it.
  const registerPerkBadgeAnchor = useCallback(
    (element: HTMLElement | null) =>
      registerFeedbackAnchor(FEEDBACK_ANCHORS.perkBadge, element),
    [],
  );

  const totalWeeklyExpenses = calculateWeeklyExpenses(player);
  const weeklySalary = getEffectiveWeeklySalary(player, currentJob);
  const jobFocusStress = getEffectiveJobFocusStress(
    player,
    currentJob,
    activeModifiers,
  );

  // TEMPORARY tester shortcut: 4 rapid taps on the settings button unlock every theme.
  const handleSettingsTap = () => {
    const now = Date.now();
    const taps = settingsTapsRef.current;
    taps.count = now - taps.last < 1500 ? taps.count + 1 : 1;
    taps.last = now;
    if (taps.count < 2) return false;
    if (taps.count >= 4) {
      taps.count = 0;
      unlockAllThemes();
    }
    return true; // keep the user on the current page during the tap streak
  };

  const handleOpenAlert = () => {
    setShowAlert(true);
  };

  const handleReadAlert = () => {
    setShowAlert(false);
    setHasReadStorageWarning(true);
  };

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
    <header className="ui-header sticky top-0 z-20 flex flex-col gap-2 pt-4">
      <section className="flex items-stretch justify-between px-5">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <ToggleIndexLink
              pathTo="/settings"
              className="self-center"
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
              <button
                type="button"
                ref={registerPerkBadgeAnchor}
                onClick={() => openPerkDraftModal()}
                aria-label={t("perks:header.claimUpgradeAria", {
                  count: player.pendingUpgrades,
                })}
                title={t("perks:header.claimUpgradeTooltip")}
                className="bg-xp/15 border-xp text-xp hover:bg-xp/15 inline-flex animate-pulse cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold transition-transform active:scale-95"
              >
                <ArrowBigUpDash className="h-4 w-4 shrink-0" />
                <span>{player.pendingUpgrades}</span>
              </button>
            )}
          </div>

          <div className="text-xp flex items-center justify-between gap-2 text-sm font-semibold">
            <span>
              {t("common.lv")}.<AnimatedNumber value={player.level} />
            </span>
            <span>
              XP <span ref={xpAnchorRef}><AnimatedNumber value={player.currentXp} /></span>
              <span className="text-xp">/{getXpForNextLevel(player.level)}</span>
            </span>
          </div>
          <ProgressBar
            color="bg-xp"
            height="h-3"
            current={player.currentXp}
            max={getXpForNextLevel(player.level)}
          />
        </div>
        {!hasReadStorageWarning && (
          <button
            type="button"
            onClick={handleOpenAlert}
            className="text-warning flex animate-pulse cursor-pointer flex-col items-center justify-center"
          >
            <TriangleAlert className="h-8 w-8" />
            <span className="text-sm">{t("common.clickHere")}</span>
          </button>
        )}
        {showAlert && <StorageWarning handleReadAlert={handleReadAlert} />}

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
              formatter={(value) =>
                value < 0
                  ? `-$${Math.abs(Math.round(value)).toLocaleString()}`
                  : `$${Math.round(value).toLocaleString()}`
              }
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
    </header>
  );
};

export default Header;
