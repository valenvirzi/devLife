import { createFileRoute } from "@tanstack/react-router";
import ResetGameBtn from "../components/ResetGameBtn";
import { useGameStore } from "../store/useGameStore";
import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";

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
    <main className="flex flex-col gap-2 p-5">
      <button
        onClick={handleEdit}
        className="flex items-center gap-2 self-start"
      >
        <h1 className="text-3xl font-semibold">{player.name}</h1>
        <Pencil className="h-4 w-4" />
      </button>
      <section>
        <h2>{t("stats.attributes")}</h2>
        <ul>
          <li>
            {t("stats.programming")}: {player.programmingSkills}
          </li>
          <li>
            {t("stats.softSkills")}: {player.softSkills}
          </li>
          <li>
            {t("stats.learning")}: {player.learningSkills}
          </li>
        </ul>
      </section>
      <ResetGameBtn />
    </main>
  );
}
