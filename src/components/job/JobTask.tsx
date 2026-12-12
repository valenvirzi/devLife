import {
  ArrowBigUpDash,
  BookOpen,
  MessageSquare,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Task } from "../../gameEngine/interfaces/Task";
import { calculateTaskRewardBreakdown } from "../../gameEngine/jobEngine";
import { getEffectiveWorkEnergyCost } from "../../gameEngine/perks";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import ProgressBar from "../ProgressBar";

interface JobTaskProps {
  task: Task;
}

const JobTask = ({ task }: JobTaskProps) => {
  const { t } = useTranslation(["common", "jobs", "perks", "errors"]);
  const {
    player,
    currentJob,
    addProgressToCurrentJobTask,
    claimJobTaskRewards,
  } = useGameStore();

  const percentage = Math.min(
    100,
    Math.max(0, (task.currentProgress / task.requiredProgress) * 100),
  );

  const isComplete = task.currentProgress >= task.requiredProgress;
  const effectiveEnergyCost = getEffectiveWorkEnergyCost(
    player,
    task.costPerProgress,
  );
  const rewardPreview = currentJob
    ? calculateTaskRewardBreakdown(currentJob, task, player)
    : null;

  const handleWorkOnTask = () => {
    const result = addProgressToCurrentJobTask();
    if (!result.success) {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
      return;
    }

    if (result.wasCritical) {
      toast.success(
        t("perks:notifications.luckyBreakCrit", { bonus: result.critBonus }),
      );
    }

    if (result.isCompleted) {
      toast.info(t("jobs:task.completedReadyToClaim"));
    }
  };

  const handleClaimRewards = () => {
    const result = claimJobTaskRewards();
    if (!result.success) {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
      return;
    }

    const extraParts: string[] = [];
    if (result.bonusXp > 0) {
      if (result.learningBonusPercent > 0) {
        extraParts.push(
          t("jobs:task.bonusXpNote", {
            bonusXp: result.bonusXp,
            percent: result.learningBonusPercent,
          }),
        );
      } else {
        extraParts.push(
          `+${result.bonusXp} ${t("perks:notifications.perkXpNote")}`,
        );
      }
    }
    if (result.softSkillsGained > 0) {
      extraParts.push(
        `+${result.softSkillsGained} ${t("stats.softSkills")}`,
      );
    }
    if (result.learningSkillsGained > 0) {
      extraParts.push(
        `+${result.learningSkillsGained} ${t("stats.learningSkills")}`,
      );
    }

    const baseMessage = t("jobs:task.rewardsClaimed", {
      xp: result.totalXp,
    });
    toast.success(
      extraParts.length > 0
        ? `${baseMessage} (${extraParts.join(", ")})`
        : baseMessage,
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
            {t("jobs:jobs.currentTask")}
          </span>
          <span
            className={`text-sm font-medium ${task.duration < 2 ? "text-error" : "text-text-muted"}`}
          >
            {task.duration < 2 ? "⚠ " : ""}
            {task.duration} {t("common.weeksLeft")}
          </span>
        </div>
        <h3 className="text-text leading-none font-semibold text-pretty">
          {task.name}
        </h3>
      </div>
      <div>
        <div className="flex flex-col text-right">
          <span
            className={`font-mono text-xl font-bold ${isComplete ? "text-success" : "text-text"}`}
          >
            {Math.floor(task.currentProgress)}
            <span className="text-text-muted mx-1 text-sm">/</span>
            {task.requiredProgress}
          </span>
          <span className="text-text-muted font-mono text-xs">
            {percentage.toFixed(0)}% {t("common.complete")}
          </span>
        </div>
        <ProgressBar
          color="bg-primary"
          height="h-4"
          current={task.currentProgress}
          max={task.requiredProgress}
          isComplete={isComplete}
        />
      </div>
      <div className="flex flex-col justify-between gap-4">
        <div className="flex items-center gap-1">
          <button
            className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded p-2 text-sm font-bold transition-all active:scale-95 ${isComplete ? "bg-success text-button-text hover:brightness-110" : "bg-button text-button-text hover:brightness-110"}`}
            type="button"
            onClick={isComplete ? handleClaimRewards : handleWorkOnTask}
          >
            <span>
              {isComplete
                ? t("common.claimRewards")
                : t("jobs:jobs.workOnTask")}
            </span>
            {isComplete ? null : (
              <div className="flex items-center gap-0.5">
                <Zap strokeWidth={3} className="text-energy-stat h-4 w-4" />
                <span className="text-energy-stat font-medium tracking-wide">
                  {effectiveEnergyCost}
                </span>
              </div>
            )}
          </button>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
            {t("common.rewards")}
          </span>
          <ul className="flex flex-wrap items-center gap-3 text-sm">
            <li className="flex items-center gap-1">
              <ArrowBigUpDash className="text-xp h-5 w-5" />
              <span className="font-semibold">
                +{rewardPreview ? rewardPreview.totalXp : task.rewardExp} XP
              </span>
              {rewardPreview && rewardPreview.bonusXp > 0 && (
                <span className="text-xp text-xs">
                  (+
                  {rewardPreview.baseXp > 0
                    ? Math.round(
                        (rewardPreview.bonusXp / rewardPreview.baseXp) * 100,
                      )
                    : rewardPreview.learningBonusPercent}
                  %)
                </span>
              )}
            </li>
            {rewardPreview && rewardPreview.softSkillsGained > 0 && (
              <li className="text-accent flex items-center gap-1 text-xs font-semibold">
                <MessageSquare className="h-3.5 w-3.5" />
                <span>
                  +{rewardPreview.softSkillsGained} {t("stats.softSkills")}
                </span>
              </li>
            )}
            {rewardPreview && rewardPreview.learningSkillsGained > 0 && (
              <li className="text-primary flex items-center gap-1 text-xs font-semibold">
                <BookOpen className="h-3.5 w-3.5" />
                <span>
                  +{rewardPreview.learningSkillsGained}{" "}
                  {t("stats.learningSkills")}
                </span>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default JobTask;
