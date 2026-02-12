import { createFileRoute } from "@tanstack/react-router";
import ResetGameBtn from "../components/ResetGameBtn";
import { useGameStore } from "../store/useGameStore";
import {
  BookUp2,
  Brain,
  ChevronsUp,
  Keyboard,
  Pencil,
  Speech,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import ProgressBarStatSection from "../components/ProgressBarStatSection";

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

  const mainStats = [
    {
      title: "energy",
      current: player.currentEnergy,
      max: player.energyMax,
      recovery: player.energyRecovery,
      border: "border-energy-stat",
      bg: "bg-energy-stat",
      icon: Zap,
    },
    {
      title: "focus",
      current: player.currentFocus,
      max: player.focusMax,
      recovery: player.focusRecovery,
      border: "border-focus-stat",
      bg: "bg-focus-stat",
      icon: Brain,
    },
  ];

  const attributes = [
    {
      title: "programming",
      icon: Keyboard,
      border: "border-primary",
      color: "primary",
      current: player.programmingSkills,
      max: 100,
    },
    {
      title: "softSkills",
      icon: Speech,
      border: "border-primary",
      color: "primary",
      current: player.softSkills,
      max: 100,
    },
    {
      title: "learning",
      icon: BookUp2,
      border: "border-primary",
      color: "primary",
      current: player.learningSkills,
      max: 100,
    },
  ];

  return (
    <main className="flex flex-col gap-2 p-5">
      <button
        onClick={handleEdit}
        className="flex items-center gap-2 self-start"
      >
        <h1 className="text-3xl font-semibold">{player.name}</h1>
        <Pencil className="h-4 w-4" />
      </button>
      <section className="flex flex-col gap-1">
        {/* TODO: Add experience section with pending upgrades button */}
        <h2 className="text-lg font-semibold">Experience</h2>
        <div>Level {player.level}</div>
      </section>
      <hr className="border-border" />
      <section className="flex flex-col">
        <h2 className="text-lg font-semibold">Main Stats</h2>
        <ul className="flex flex-col gap-2 py-2 text-sm">
          {mainStats.map((stat) => (
            <li className="flex gap-2" key={stat.title}>
              <ProgressBarStatSection
                border={stat.border}
                bg={stat.bg}
                title={stat.title}
                current={stat.current}
                max={stat.max}
                icon={stat.icon}
              />
              <article
                className={`${stat.border} relative mt-2 flex w-22 items-center justify-center rounded-lg border p-4`}
              >
                <div className="bg-background absolute -top-3 left-2 flex items-center gap-1 px-2 font-semibold">
                  <ChevronsUp className="h-4 w-4" />
                </div>
                <div className="flex items-center justify-center">
                  <span className="text-lg font-semibold">{stat.recovery}</span>
                  <span className="text-text-muted">/{t("common.week")}</span>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </section>
      <hr className="border-border" />
      <section className="flex flex-col">
        <h2 className="text-lg font-semibold">{t("stats.attributes")}</h2>
        <ul className="flex flex-col gap-2 py-2 text-sm">
          {attributes.map((attr) => (
            <li key={attr.title}>
              <ProgressBarStatSection
                border={attr.border}
                bg={`bg-${attr.color}`}
                title={attr.title}
                current={attr.current}
                max={attr.max}
                icon={attr.icon}
              />
            </li>
          ))}
        </ul>
      </section>
      <ResetGameBtn />
    </main>
  );
}
