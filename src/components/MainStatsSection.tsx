import { Brain, Zap } from "lucide-react";
import { useGameStore } from "../store/useGameStore";
import CircularProgressChart from "./CircularProgressChart";

const MainStatsSection = () => {
  const { player, currentJob } = useGameStore();

  const mainStats = [
    {
      label: "energy",
      value: player.currentEnergy,
      projected: Math.max(
        Math.min(
          player.currentEnergy + player.energyRecovery,
          player.energyMax,
        ),
        0,
      ),
      max: player.energyMax,
      icon: Zap,
      color: "text-energy-stat",
    },
    {
      label: "mental",
      value: player.currentMental,
      projected: Math.max(
        Math.min(
          player.currentMental +
            player.mentalRecovery -
            (currentJob?.statImpact.mental || 0),
          player.mentalMax,
        ),
        0,
      ),
      max: player.mentalMax,
      icon: Brain,
      color: "text-mental-stat",
    },
  ];

  return (
    <div className="flex justify-evenly gap-2 overflow-x-auto">
      {mainStats.map((stat) => (
        <CircularProgressChart
          key={stat.label}
          value={stat.value}
          projected={stat.projected}
          max={stat.max}
          color={stat.color}
          icon={stat.icon}
          label={stat.label}
        />
      ))}
    </div>
  );
};

export default MainStatsSection;
