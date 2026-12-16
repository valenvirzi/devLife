import {
  ArrowBigUpDash,
  BookOpen,
  MessageSquare,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import type { Task } from "../../gameEngine/interfaces/Task";
import { calculateTaskRewardBreakdown } from "../../gameEngine/jobEngine";
import { getEffectiveWorkEnergyCost } from "../../gameEngine/perks";
import { useGameStore } from "../../store/useGameStore";
import ProgressBar from "../ProgressBar";
import { getTaskSessionsLeft } from "../../gameEngine/workSessions";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import { Pressable } from "../motion/Pressable";
import { useSuccessPulse } from "../motion/useSuccessPulse";
import FocusButton from "../minigames/FocusButton";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";
import { useFeedbackAnchor } from "../../feedback/useFeedbackAnchor";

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
    crunchCurrentJobTask,
  } = useGameStore();
  const [workSummary, setWorkSummary] = useState("");
  const progressAnchorRef = useFeedbackAnchor<HTMLDivElement>(FEEDBACK_ANCHORS.currentJobTask);
  // One highlight for the primary button (Work, then Claim) and one for Crunch.
  const [primaryPulse, pulsePrimary] = useSuccessPulse();
  const [crunchPulse, pulseCrunch] = useSuccessPulse();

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
  const sessionsLeft = currentJob
    ? getTaskSessionsLeft(player, currentJob, task)
    : 0;
  const canWork = !isComplete && player.currentEnergy >= effectiveEnergyCost;
  // Disabled-with-reason (GDD 05): the button says why it is unavailable.
  const energyReason = t("jobs:jobs.needsEnergy", { cost: effectiveEnergyCost });
  const needsEnergy = !isComplete && !canWork;

  const handleWorkOnTask = () => {
    if (!canWork) return;
    const result = addProgressToCurrentJobTask();
    if (result.success) pulsePrimary();
  };

  const handleCrunchTask = () => {
    if (!canWork) return;
    const result = crunchCurrentJobTask();
    if (result.success) {
      pulseCrunch();
      setWorkSummary(
        t("jobs:jobs.sessionSummary", {
          sessions: result.sessionsCompleted,
          progress: result.progressAdded,
          energy: result.energySpent,
        }),
      );
    }
  };

  const handleClaimRewards = () => {
    const result = claimJobTaskRewards();
    if (result.success) pulsePrimary();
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
          {task.nameKey
            ? t(task.nameKey, { defaultValue: task.name })
            : task.name}
        </h3>
      </div>
      <div ref={progressAnchorRef}>
        <div className="flex flex-col text-right">
          <span
            className={`font-mono text-xl font-bold ${isComplete ? "text-success" : "text-text"}`}
          >
            <AnimatedNumber value={Math.floor(task.currentProgress)} />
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
        {!isComplete && (
          <div className="text-text-muted flex items-center justify-between text-xs">
            <span>
              {t("jobs:jobs.sessionsLeft", { count: sessionsLeft })}
            </span>
            <span>
              {t("jobs:jobs.sessionCost", { cost: effectiveEnergyCost })}
            </span>
          </div>
        )}
        <div className="flex items-center gap-1">
          <Pressable
            className={`flex h-10 w-full items-center justify-center gap-2 p-2 text-sm font-bold ${isComplete || canWork ? "cursor-pointer" : ""} ${isComplete ? "ui-button-success" : "ui-button-primary"}`}
            type="button"
            data-tour="work-task"
            onClick={isComplete ? handleClaimRewards : handleWorkOnTask}
            disabled={!isComplete && !canWork}
            title={needsEnergy ? energyReason : undefined}
            pulseKey={primaryPulse}
          >
            <span>
              {isComplete
                ? t("common.claimRewards")
                : needsEnergy
                  ? energyReason
                  : t("jobs:jobs.workOnTask")}
            </span>
            {isComplete || needsEnergy ? null : (
              <div className="flex items-center gap-0.5">
                <Zap strokeWidth={3} className="h-4 w-4" aria-hidden="true" />
                <span className="font-medium tracking-wide">
                  {effectiveEnergyCost}
                </span>
              </div>
            )}
          </Pressable>
          {!isComplete && (
            <Pressable
              className={`ui-button-secondary flex h-10 w-full items-center justify-center p-2 text-sm font-bold ${canWork ? "cursor-pointer" : ""}`}
              type="button"
              onClick={handleCrunchTask}
              disabled={!canWork}
              title={needsEnergy ? energyReason : undefined}
              pulseKey={crunchPulse}
            >
              {needsEnergy ? energyReason : t("jobs:jobs.crunch")}
            </Pressable>
          )}
        </div>
        {!isComplete && <FocusButton context="jobTask" />}
        {workSummary && (
          <span className="text-text-muted text-xs" aria-live="polite">
            {workSummary}
          </span>
        )}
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
