import { useGameStore } from "../../store/useGameStore";
import { getXpForNextLevel } from "../../gameEngine/xpFormulas";
import { calculateWeeklyExpenses } from "../../gameEngine/advanceWeek";
import ProgressBar from "../ProgressBar";
import ToggleIndexLink from "./ToggleIndexLink";
import {
  Brain,
  CalendarClock,
  ChevronRight,
  Settings2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { useState } from "react";
import StorageWarning from "./StorageWarning";
import { useTranslation } from "react-i18next";
import MainStatHeader from "./MainStatHeader";

const Header = () => {
  const { t } = useTranslation();
  const [showAlert, setShowAlert] = useState<boolean>(false);
  const {
    player,
    currentWeek,
    currentJob,
    hasReadStorageWarning,
    setHasReadStorageWarning,
  } = useGameStore();

  const totalWeeklyExpenses = calculateWeeklyExpenses(player);
  const weeklySalary = currentJob?.salary ?? 0;
  const jobFocusStress = Math.max(0, currentJob?.statImpact.focus ?? 0);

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
      current: player.currentEnergy,
      max: player.energyMax,
      recovery: player.energyRecovery,
      stress: 0,
      border: "border-energy-stat",
      bg: "bg-energy-stat",
      text: "text-energy-stat",
      icon: Zap,
    },
    {
      title: "stats.focus",
      current: player.currentFocus,
      max: player.focusMax,
      recovery: player.focusRecovery,
      stress: jobFocusStress,
      border: "border-focus-stat",
      bg: "bg-focus-stat",
      text: "text-focus-stat",
      icon: Brain,
    },
  ];

  return (
    <header className="bg-background border-b-text-muted/50 sticky top-0 z-20 flex flex-col gap-2 border-b pt-4">
      <section className="flex items-stretch justify-between px-5">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-stretch gap-2">
            <ToggleIndexLink pathTo="/settings" className="self-center">
              <Settings2 className="h-6 w-6" />
            </ToggleIndexLink>
            <ToggleIndexLink
              pathTo="/player"
              className={`flex items-center hover:cursor-pointer ${player.pendingUpgrades > 0 ? "animate-pulse" : ""}`}
            >
              <h1 className="text-xl font-bold tracking-tight">
                {player.name}
              </h1>
              <ChevronRight strokeWidth={3} className="h-5 w-5" />
            </ToggleIndexLink>
          </div>

          <div className="text-xp flex items-center justify-between gap-2 text-sm font-semibold">
            <span>
              {t("common.lv")}.{player.level}
            </span>
            <span>
              XP {player.currentXp}
              <span className="text-xp/80">
                /{getXpForNextLevel(player.level)}
              </span>
            </span>
          </div>
          <ProgressBar
            color="bg-blue-400"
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
            className={`flex items-center gap-1 text-right text-xl font-bold ${
              player.money < 0 ? "text-error" : "text-money"
            }`}
          >
            <span>
              {player.money < 0
                ? `-$${Math.abs(player.money)}`
                : `$${player.money}`}
            </span>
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
              {t("common.week")} {currentWeek}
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
            />
            <hr className="border-border" />
          </div>
        ))}
      </section>
    </header>
  );
};

export default Header;
