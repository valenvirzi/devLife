import { createFileRoute } from "@tanstack/react-router";
import ResetGameBtn from "../components/ResetGameBtn";
import { useGameStore } from "../store/useGameStore";
import { BookUp2, Keyboard, Pencil, Speech } from "lucide-react";
import { useTranslation } from "react-i18next";
import ProgressBar from "../components/ProgressBar";

export const Route = createFileRoute("/player")({
  component: RouteComponent,
});

function RouteComponent() {
  const { player, changePlayerName } = useGameStore();
  const { t } = useTranslation();

  const handleEdit = () => {
    const newName = prompt("Enter your new name:", player.name);
    if (newName && newName.trim() !== "") {
      changePlayerName(newName.trim());
    }
  };

  return (
    <main className="flex flex-col gap-4 p-5">
      <button
        onClick={handleEdit}
        className="flex items-center gap-2 self-start"
      >
        <h1 className="text-3xl font-semibold">{player.name}</h1>
        <Pencil className="h-4 w-4" />
      </button>
      <section>
        {/* TODO: Add experience section with pending upgrades button */}
        <h2 className="text-lg font-semibold">Pending Upgrades</h2>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{t("stats.attributes")}</h2>
        <ul className="flex flex-col gap-2 text-sm">
          <li className="border-primary relative mt-2 rounded-lg border p-4 pt-2">
            <div className="bg-background absolute -top-3 left-2 flex items-center gap-2 px-2 font-semibold">
              <Keyboard className="h-4 w-4" />
              <span>{t("stats.programming")}</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-baseline gap-0.5 self-end">
                <span className="text-base font-semibold">
                  {player.programmingSkills}
                </span>
                <span className="text-text-muted text-xs">/100</span>
              </div>
              <ProgressBar
                color="bg-primary"
                height="h-4"
                current={player.programmingSkills}
                max={100}
              />
            </div>
          </li>
          <li className="border-primary relative mt-2 rounded-lg border p-4 pt-2">
            <div className="bg-background absolute -top-3 left-2 flex items-center gap-2 px-2 font-semibold">
              <Speech className="h-4 w-4" />
              <span>{t("stats.softSkills")}</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-baseline gap-0.5 self-end">
                <span className="text-base font-semibold">
                  {player.softSkills}
                </span>
                <span className="text-text-muted text-xs">/100</span>
              </div>
              <ProgressBar
                color="bg-primary"
                height="h-4"
                current={player.softSkills}
                max={100}
              />
            </div>
          </li>
          <li className="border-primary relative mt-2 rounded-lg border p-4 pt-2">
            <div className="bg-background absolute -top-3 left-2 flex items-center gap-2 px-2 font-semibold">
              <BookUp2 className="h-4 w-4" />
              <span>{t("stats.learning")}</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-baseline gap-0.5 self-end">
                <span className="text-base font-semibold">
                  {player.learningSkills}
                </span>
                <span className="text-text-muted text-xs">/100</span>
              </div>
              <ProgressBar
                color="bg-primary"
                height="h-4"
                current={player.learningSkills}
                max={100}
              />
            </div>
          </li>
        </ul>
      </section>
      <ResetGameBtn />
    </main>
  );
}
