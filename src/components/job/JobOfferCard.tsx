import { useState } from "react";
import {
  Bookmark,
  Brain,
  Briefcase,
  Clock,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import RemoteTag from "../RemoteTag";
import type { Job } from "../../gameEngine/interfaces/Job";
import { useGameStore } from "../../store/useGameStore";
import { getSortedJobRequirements } from "../../gameEngine/getSortedJobRequirements";
import { useTranslation } from "react-i18next";
import { toast } from "../../store/useToastStore";
import { ConfirmModal } from "../modals";

const SkillTag = ({
  name,
  level,
  isMet,
}: {
  name: string;
  level: number;
  isMet: boolean;
}) => {
  const { t } = useTranslation();
  return (
    <li
      className={`flex items-center justify-between rounded border px-2 py-1 text-xs ${isMet ? "border-success/50 bg-success/20" : "border-border bg-background"}`}
    >
      <span
        className={`mr-2 capitalize ${isMet ? "text-success" : "text-text"}`}
      >
        {name}
      </span>
      <span className="text-xp font-bold">
        {t("common.lv")}.{level}
      </span>
    </li>
  );
};

const JobOfferCard = ({ job }: { job: Job }) => {
  const {
    player,
    currentJob,
    startJob,
    generateNewJobTask,
    toggleBookmarkJob,
  } = useGameStore();
  const { t } = useTranslation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const requirementsList = getSortedJobRequirements(player, job.requirements);

  const executeJobStart = () => {
    const result = startJob(job);
    if (result.success) {
      generateNewJobTask();
    } else {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
    }
  };

  const handleApply = () => {
    // TODO: Change this to a "Submit Application" flow where there's a chance of rejection based on player stats
    const shouldConfirmJobChange = !!currentJob && currentJob.id !== job.id;

    if (shouldConfirmJobChange) {
      setIsConfirmOpen(true);
      return;
    }

    executeJobStart();
  };

  const handleConfirmLeaveJob = () => {
    setIsConfirmOpen(false);
    executeJobStart();
  };

  const handleCancelLeaveJob = () => {
    setIsConfirmOpen(false);
    toast.info(t("jobs:jobs.quitCancelled"));
  };

  const handleBookmarkJob = () => {
    toggleBookmarkJob(job.id);
  };

  const isContract = !!job.duration;

  return (
    <div className="border-border text-text bg-background relative w-full max-w-md overflow-hidden rounded-lg border-2 font-sans">
      {/* 1. HEADER: Role & Company */}
      <div className="border-border bg-background border-b px-4 py-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-start justify-between text-lg">
            <div className="flex items-center gap-3">
              <span className="text-text-muted font-medium">
                {job.seniorityLevel}
              </span>
            </div>
            <div className="text-right">
              <div className="text-money font-bold">
                ${job.salary}
                <span className="text-text-muted text-xs">
                  /{t("common.week")}
                </span>
              </div>
            </div>
          </div>
          <h2 className="text-text text-lg font-bold tracking-tight">
            {job.title}
          </h2>
          <div className="text-text-muted flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Briefcase className="h-3.5 w-3.5" />
              <span>{job.company}</span>
            </div>
            {job.isRemote && <RemoteTag />}
          </div>
        </div>
      </div>

      {/* 2. STATS GRID: The Cost/Benefit Analysis */}
      <div className="divide-border border-border grid grid-cols-2 divide-x border-b">
        {/* Costs (Impacts) */}
        <div className="flex flex-col gap-2 p-4">
          <p className="text-text-muted text-xs font-semibold tracking-wider uppercase">
            {t("jobs:jobs.weeklyCost")}
          </p>

          <div className="flex items-center gap-2 text-sm">
            <div className="text-focus-stat flex items-center gap-2">
              <Brain className="h-4 w-4" />
              <span>Focus</span>
            </div>
            <span
              className={`font-semibold ${job.statImpact.focus > 0 ? "text-error" : "text-success"}`}
            >
              {job.statImpact.focus < 0 ? "+" : "-"}
              {job.statImpact.focus}
            </span>
          </div>
          <hr className="border-border" />
          <p className="text-text-muted text-xs font-semibold tracking-wider uppercase">
            {t("jobs:jobs.taskCost")}
          </p>
          <div className="flex items-center gap-2 text-sm">
            <div className="text-energy-stat flex items-center gap-2">
              <Zap className="h-4 w-4" /> <span>{t("stats.energy")}</span>
            </div>
            <span
              className={`font-semibold ${job.statImpact.energy > 0 ? "text-error" : "text-success"}`}
            >
              {job.statImpact.energy < 0 ? "+" : "-"}
              {job.statImpact.energy}
            </span>
          </div>
        </div>

        {/* Benefits (Learning/Growth) */}
        <div className="flex flex-col gap-2 p-4">
          <p className="text-text-muted text-xs font-semibold tracking-wider uppercase">
            {t("stats.xpBonus")}
          </p>

          {job.statImpact.learningSkills ? (
            <div className="flex items-center gap-2 text-sm">
              <div className="text-xp flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
              </div>
              <span className="text-xp font-semibold">
                +{job.statImpact.learningSkills}%
              </span>
            </div>
          ) : (
            <div className="text-text-muted text-xs italic">
              {t("stats.noBonus")}
            </div>
          )}

          <hr className="border-border" />
          <div className="flex flex-col gap-2">
            <p className="text-text-muted text-xs font-semibold tracking-wider uppercase">
              {t("jobs:jobs.contract")}
            </p>
            <div className="text-warning flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              <span>
                {isContract
                  ? `${job.duration} ${t("common.week")}s`
                  : t("jobs:jobs.indefinite")}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* 3. REQUIREMENTS (The "Can I apply?" check) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-end justify-between">
            <h3 className="text-text text-sm font-semibold uppercase">
              {t("jobs:jobs.requirements")}
            </h3>
            <div className="text-text-muted flex items-center gap-1 text-xs">
              <Users className="h-3.5 w-3.5" />
              <span>
                {job.otherApplicants} {t("jobs:jobs.applicants")}
              </span>
            </div>
          </div>

          <div className="border-border/50 bg-background/50 flex flex-col gap-2 rounded-lg border p-2">
            {/* Years XP */}
            <div className="border-border flex items-center justify-between border-b pb-2 text-sm">
              <span className="text-text-muted">
                {t("jobs:jobs.minExperience")}
              </span>
              <span className="text-text">
                {job.requirements.minExperience} {t("common.week")}s
              </span>
            </div>

            {/* Skills Grid */}
            <ul className="flex flex-wrap gap-2">
              {requirementsList.map((requirement) => (
                <SkillTag
                  key={requirement.name}
                  name={requirement.name}
                  level={requirement.level}
                  isMet={requirement.isMet}
                />
              ))}
            </ul>
          </div>
        </div>

        {/* 4. ACTION BUTTONS */}
        <div className="flex items-stretch gap-2">
          <button
            onClick={handleApply}
            className="bg-button text-button-text flex w-full cursor-pointer items-center justify-center gap-2 rounded-sm px-4 py-3 font-bold transition-all hover:brightness-110 active:scale-95"
          >
            {t("jobs:jobs.applyButton")}
          </button>
          <button
            className="text-button border-button flex aspect-square h-fit min-w-12 cursor-pointer items-center justify-center rounded-sm border p-2"
            type="button"
            onClick={handleBookmarkJob}
          >
            <Bookmark
              className="h-8 w-8"
              fill={job.isBookmarked ? "currentColor" : "transparent"}
            />
          </button>
        </div>
      </div>
      <ConfirmModal
        isOpen={isConfirmOpen}
        title={t("jobs:jobs.leaveJobTitle")}
        message={t("jobs:jobs.leaveJobConfirm")}
        variant="warning"
        onConfirm={handleConfirmLeaveJob}
        onCancel={handleCancelLeaveJob}
      />
    </div>
  );
};

export default JobOfferCard;
