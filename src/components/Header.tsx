import { useGameStore } from "../store/useGameStore";
import { getXpForNextLevel } from "../gameEngine/xpFormulas";
import ProgressBar from "./ProgressBar";
import { Link } from "@tanstack/react-router";
import { Banknote, CalendarClock, TriangleAlert, UserCog } from "lucide-react";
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
    <header className="sticky top-0 z-10 flex items-stretch justify-between border-b border-slate-700 bg-gradient-to-r from-slate-800 to-slate-900 px-5 py-4 text-white">
      <div className="flex flex-col gap-0.5">
        <Link
          to="/player"
          className="flex items-center gap-1 hover:cursor-pointer"
        >
          <UserCog size={20} />
          <h1 className="text-xl font-bold tracking-tight">
            {t(`common.${player.name}`)}
          </h1>
        </Link>

        <div className="flex items-center justify-between gap-2 text-sm font-semibold text-blue-300">
          <span>
            {t("common.lv")}.{player.level}
          </span>
          <span>
            XP {player.currentXp}/
            <span className="text-blue-400">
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
          className="flex animate-pulse cursor-pointer flex-col items-center justify-center text-red-400"
        >
          <TriangleAlert size={30} />
          <span className="text-sm">{t("common.clickHere")}</span>
        </button>
      )}
      {showAlert && <StorageWarning handleReadAlert={handleReadAlert} />}
      <div className="flex flex-col items-end justify-around">
        <div className="flex items-center gap-1 text-right text-xl font-bold text-emerald-400">
          <Banknote size={16} />
          <span>{player.money}</span>
        </div>
        <div className="flex items-center gap-1 text-sm text-slate-400">
          <CalendarClock size={16} />
          <span>
            {t("common.week")} {currentWeek}
          </span>
        </div>
      </div>
    </header>
  );
};

export default Header;
