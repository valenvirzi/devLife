import { useGameStore } from "../store/useGameStore";
import { getXpForNextLevel } from "../gameEngine/xpFormulas";
import ProgressBar from "./ProgressBar";
import ToggleIndexLink from "./ToggleIndexLink";
import {
  Banknote,
  CalendarClock,
  ChevronRight,
  Settings2,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import StorageWarning from "./StorageWarning";
import { useTranslation } from "react-i18next";

const Header = () => {
  const { t } = useTranslation();
  const [showAlert, setShowAlert] = useState<boolean>(false);
  const {
    player,
    currentWeek,
    hasReadStorageWarning,
    setHasReadStorageWarning,
  } = useGameStore();

  // TODO: Move this function to the player page
  // const handleEdit = () => {
  //   const newName = prompt("Enter your new name:", player.name);
  //   if (newName && newName.trim() !== "") {
  //     changePlayerName(newName.trim());
  //   }
  // };

  const handleOpenAlert = () => {
    setShowAlert(true);
  };

  const handleReadAlert = () => {
    setShowAlert(false);
    setHasReadStorageWarning(true);
  };

  return (
    <header className="bg-background sticky top-0 z-10 flex items-stretch justify-between border-b px-5 py-4">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-stretch gap-2">
          <ToggleIndexLink pathTo="/settings" className="self-center">
            <Settings2 className="h-6 w-6" />
          </ToggleIndexLink>
          <ToggleIndexLink
            pathTo="/player"
            className="flex items-center hover:cursor-pointer"
          >
            <h1 className="text-xl font-bold tracking-tight">
              {t(`common.${player.name}`)}
            </h1>
            <ChevronRight
              strokeWidth={3}
              className="relative top-0.5"
              className="h-5 w-5"
            />
          </ToggleIndexLink>
        </div>

        <div className="text-xp flex items-center justify-between gap-2 text-sm font-semibold">
          <span>
            {t("common.lv")}.{player.level}
          </span>
          <span>
            XP {player.currentXp}/
            <span className="text-xp/80">
              {getXpForNextLevel(player.level)}
            </span>
          </span>
        </div>
        <ProgressBar
          color="bg-blue-400"
          height="h-3"
          percentage={Math.min(
            100,
            Math.max(
              0,
              (player.currentXp / getXpForNextLevel(player.level)) * 100,
            ),
          )}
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
        <div className="text-money flex items-center gap-1 text-right text-xl font-bold">
          <Banknote className="h-4 w-4" />
          <span>{player.money}</span>
        </div>
        <div className="text-text-muted flex items-center gap-1 text-sm">
          <CalendarClock className="h-4 w-4" />
          <span>
            {t("common.week")} {currentWeek}
          </span>
        </div>
      </div>
    </header>
  );
};

export default Header;
