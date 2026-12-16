import { useTranslation } from "react-i18next";
import { useState } from "react";
import { getEffectiveWorkEnergyCost } from "../../gameEngine/perks";
import { useGameStore } from "../../store/useGameStore";
import ProgressBar from "../ProgressBar";
import { Zap } from "lucide-react";
import { getFinalProjectSessionsLeft } from "../../gameEngine/workSessions";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import { Pressable } from "../motion/Pressable";
import { useSuccessPulse } from "../motion/useSuccessPulse";
import FocusButton from "../minigames/FocusButton";
import { FEEDBACK_ANCHORS } from "../../feedback/feedbackAnchors";
import { useFeedbackAnchor } from "../../feedback/useFeedbackAnchor";

const CourseFinalProject = () => {
  const { t } = useTranslation(["common", "courses", "perks", "errors"]);
  const {
    player,
    currentCourse,
    currentCourseFinalProject,
    addProgressToCurrentCourseFinalProject,
    claimCompletedCourseRewards,
    crunchCurrentCourseFinalProject,
  } = useGameStore();
  const [workSummary, setWorkSummary] = useState("");
  const progressAnchorRef = useFeedbackAnchor<HTMLDivElement>(FEEDBACK_ANCHORS.courseFinalProject);
  // One highlight for the primary button (Work, then Claim) and one for Crunch.
  const [primaryPulse, pulsePrimary] = useSuccessPulse();
  const [crunchPulse, pulseCrunch] = useSuccessPulse();
  const currentProgress = currentCourseFinalProject?.currentProgress ?? 0;
  const requiredProgress = currentCourseFinalProject?.requiredProgress ?? 1;
  const effectiveEnergyCost = getEffectiveWorkEnergyCost(
    player,
    currentCourse?.statImpact.energy ?? 0,
  );
  const percentage = Math.min(
    100,
    Math.max(0, (currentProgress / requiredProgress) * 100),
  );
  const isComplete = currentCourseFinalProject
    ? currentCourseFinalProject.currentProgress >=
      currentCourseFinalProject.requiredProgress
    : false;
  const sessionsLeft =
    currentCourse && currentCourseFinalProject
      ? getFinalProjectSessionsLeft(
          player,
          currentCourse,
          currentCourseFinalProject,
        )
      : 0;
  const canWork =
    !isComplete &&
    player.currentEnergy >= effectiveEnergyCost &&
    Boolean(currentCourseFinalProject);

  // Disabled-with-reason (GDD 05): the button says why it is unavailable.
  const energyReason = t("courses:courses.needsEnergy", { cost: effectiveEnergyCost });
  const needsEnergy = !isComplete && !canWork;

  const handleWorkOnFinalProject = () => {
    if (!canWork) return;
    const result = addProgressToCurrentCourseFinalProject(0);
    if (result.success) pulsePrimary();
  };

  const handleCrunchFinalProject = () => {
    if (!canWork) return;
    const result = crunchCurrentCourseFinalProject();
    if (result.success) {
      pulseCrunch();
      setWorkSummary(
        t("courses:courses.sessionSummary", {
          sessions: result.sessionsCompleted,
          progress: result.progressAdded,
          energy: result.energySpent,
        }),
      );
    }
  };

  const handleClaimRewards = () => {
    const result = claimCompletedCourseRewards();
    if (result.success) pulsePrimary();
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-text-muted text-xs font-bold tracking-wider uppercase">
            {t("courses:courses.finalProject")}
          </span>
          <span
            className={`text-sm font-medium ${
              !isComplete && (currentCourse?.duration ?? 0) <= 1
                ? "text-error font-bold"
                : "text-text-muted"
            }`}
          >
            {t("courses:courses.weeksLeft", {
              count: currentCourse?.duration ?? 0,
            })}
          </span>
        </div>

        <div>
          <h3 className="font-semibold">
            {currentCourseFinalProject?.titleKey
              ? t(
                  currentCourseFinalProject.titleKey.replace(
                    /^courses:finalProjects\./,
                    "courses:courses.finalProjects.",
                  ),
                  {
                    defaultValue: currentCourseFinalProject.title,
                  },
                )
              : currentCourseFinalProject?.title}
          </h3>
          <p className="text-text-muted text-xs">
            {currentCourseFinalProject?.descriptionKey
              ? t(
                  currentCourseFinalProject.descriptionKey.replace(
                    /^courses:finalProjects\./,
                    "courses:courses.finalProjects.",
                  ),
                  {
                    defaultValue: currentCourseFinalProject.description,
                  },
                )
              : currentCourseFinalProject?.description}
          </p>
        </div>
        <div ref={progressAnchorRef}>
          <div className="flex flex-col text-right">
            <span
              className={`font-mono text-xl font-bold ${isComplete ? "text-success" : "text-text"}`}
            >
              <AnimatedNumber value={Math.floor(currentCourseFinalProject?.currentProgress ?? 0)} />
              <span className="text-text-muted mx-1 text-sm">/</span>
              {currentCourseFinalProject?.requiredProgress}
            </span>
            <span className="text-text-muted font-mono text-xs">
              {percentage.toFixed(0)}% {t("common.complete")}
            </span>
          </div>
          <ProgressBar
            color="bg-primary"
            height="h-4"
            current={currentProgress}
            max={requiredProgress}
            isComplete={isComplete}
          />
        </div>
      </div>
      {!isComplete && (
        <div className="text-text-muted flex items-center justify-between text-xs">
          <span>
            {t("courses:courses.sessionsLeft", { count: sessionsLeft })}
          </span>
          <span>
            {t("courses:courses.sessionCost", { cost: effectiveEnergyCost })}
          </span>
        </div>
      )}
      <div className="flex items-center gap-1">
        <Pressable
          className={`flex min-h-11 w-full items-center justify-center gap-2 p-2 text-sm font-bold ${isComplete || canWork ? "cursor-pointer" : ""} ${isComplete ? "ui-button-success" : "ui-button-primary"}`}
          type="button"
          onClick={isComplete ? handleClaimRewards : handleWorkOnFinalProject}
          disabled={!isComplete && !canWork}
          title={needsEnergy ? energyReason : undefined}
          pulseKey={primaryPulse}
        >
          <span>
            {isComplete
              ? t("common.claimRewards")
              : needsEnergy
                ? energyReason
                : t("courses:courses.workOnProject")}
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
            className={`ui-button-secondary flex min-h-11 w-full items-center justify-center p-2 text-sm font-bold ${canWork ? "cursor-pointer" : ""}`}
            type="button"
            onClick={handleCrunchFinalProject}
            disabled={!canWork}
            title={needsEnergy ? energyReason : undefined}
            pulseKey={crunchPulse}
          >
            {needsEnergy ? energyReason : t("courses:courses.crunch")}
          </Pressable>
        )}
      </div>
      {!isComplete && <FocusButton context="finalProject" />}
      {workSummary && (
        <span className="text-text-muted text-xs" aria-live="polite">
          {workSummary}
        </span>
      )}
    </div>
  );
};

export default CourseFinalProject;
