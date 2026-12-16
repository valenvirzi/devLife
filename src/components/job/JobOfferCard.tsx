import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Brain,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  DollarSign,
  Loader2,
  MessageSquare,
  Target,
  TrendingUp,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { getSortedJobRequirements } from "../../gameEngine/getSortedJobRequirements";
import type { Job } from "../../gameEngine/interfaces/Job";
import { calculateJobApplicationOdds } from "../../gameEngine/jobApplications";
import { compareJobOffer } from "../../gameEngine/jobComparison";
import { useGameStore } from "../../store/useGameStore";
import RemoteTag from "../RemoteTag";
import { Pressable } from "../motion/Pressable";
import { useReducedMotion } from "../motion/useReducedMotion";
import ApplyRevealModal, { type ApplyRevealOutcome } from "./ApplyRevealModal";
import ProgressRing from "./ProgressRing";

const SENDING_DELAY_MS = 220;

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
  const skillLabel = t(`skills.${name}`, { defaultValue: name });

  return (
    <li
      className={`flex items-center justify-between rounded border px-2 py-1 text-xs ${
        isMet
          ? "border-success/50 bg-success/15"
          : "border-border bg-background"
      }`}
    >
      <span className={`mr-2 ${isMet ? "text-success" : "text-text"}`}>
        {skillLabel}
      </span>
      <span className="text-xp font-bold">
        {t("common.lv")}.{level}
      </span>
    </li>
  );
};

function getChanceColorClass(percent: number): string {
  if (percent >= 65) return "text-success";
  if (percent >= 35) return "text-warning";
  return "text-error";
}

function getChanceBadgeClasses(percent: number): string {
  if (percent >= 65) {
    return "border-success/50 bg-success/15 text-success";
  }
  if (percent >= 35) {
    return "border-warning/50 bg-warning/15 text-warning";
  }
  return "border-error/50 bg-error/15 text-error";
}

const JobOfferCard = ({ job }: { job: Job }) => {
  const {
    player,
    currentJob,
    activeModifiers,
    applyToJob,
    acceptJobOffer,
    declineJobOffer,
    toggleBookmarkJob,
  } = useGameStore();
  const { t } = useTranslation(["common", "jobs"]);
  const reducedMotion = useReducedMotion();

  const [isExpanded, setIsExpanded] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [revealOutcome, setRevealOutcome] = useState<ApplyRevealOutcome | null>(
    null,
  );
  const [isRevealModalOpen, setIsRevealModalOpen] = useState(false);
  const sendTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (sendTimerRef.current !== null) {
        window.clearTimeout(sendTimerRef.current);
      }
    };
  }, []);

  const requirementsList = getSortedJobRequirements(player, job.requirements);
  const odds = calculateJobApplicationOdds(player, job, activeModifiers);
  const comparison = compareJobOffer(job, currentJob);

  const executeApply = () => {
    setIsSending(false);
    const result = applyToJob(job.id);
    if (!result.success) return;

    if (result.accepted) {
      setRevealOutcome({
        accepted: true,
        hireChancePercent: result.odds.hireChancePercent,
      });
      setIsRevealModalOpen(true);
    } else {
      setRevealOutcome({
        accepted: false,
        hireChancePercent: result.odds.hireChancePercent,
        focusPenalty: result.focusPenalty,
        biggestGap: result.biggestGap,
      });
      setIsRevealModalOpen(true);
    }
  };

  const handleApply = () => {
    if (isSending) return;
    if (job.applicationStatus === "offered") {
      setRevealOutcome({
        accepted: true,
        hireChancePercent: odds.hireChancePercent,
      });
      setIsRevealModalOpen(true);
      return;
    }

    if (reducedMotion) {
      executeApply();
      return;
    }

    setIsSending(true);
    sendTimerRef.current = window.setTimeout(executeApply, SENDING_DELAY_MS);
  };

  const handleAcceptOffer = () => {
    setIsRevealModalOpen(false);
    acceptJobOffer(job.id);
  };

  const handleDeclineOffer = () => {
    setIsRevealModalOpen(false);
    declineJobOffer(job.id);
  };

  const handleBookmarkJob = () => {
    toggleBookmarkJob(job.id);
  };

  const isContract = !!job.duration;
  const isRejected = job.applicationStatus === "rejected";
  const isDeclined = job.applicationStatus === "declined";
  const isOffered = job.applicationStatus === "offered";
  const isUnavailable = isRejected || isDeclined;

  const applyButtonLabel = isSending
    ? t("jobs:application.sending")
    : isRejected
      ? t("jobs:application.statusRejected")
      : isDeclined
        ? t("jobs:application.statusDeclined")
        : isOffered
          ? t("jobs:application.reviewOffer")
          : t("jobs:jobs.applyButton");

  const jobTitle = job.titleKey
    ? t(job.titleKey, { ...job.titleParams, defaultValue: job.title })
    : job.title;

  const hasComparisonChips =
    comparison !== null &&
    (comparison.salaryDelta !== 0 ||
      comparison.focusStressDelta !== 0 ||
      comparison.energyCostDelta !== 0 ||
      comparison.xpBonusDelta !== 0);

  return (
    <article
      className={`ui-card relative w-full max-w-md overflow-hidden font-sans ${isUnavailable ? "opacity-80" : ""}`}
    >
      {/* COMPACT HEADER */}
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-text-muted font-semibold uppercase">
                {t(`jobs:templates.levels.${job.seniorityLevel}`, {
                  defaultValue: job.seniorityLevel,
                })}
              </span>
              {job.isRemote && <RemoteTag />}
              {isRejected && (
                <span className="border-error/50 bg-error/15 text-error inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-semibold">
                  <XCircle className="h-3 w-3" aria-hidden="true" />
                  {t("jobs:application.statusRejected")}
                </span>
              )}
              {isDeclined && (
                <span className="ui-surface text-text-muted inline-flex items-center gap-1 px-1.5 py-0.5 font-semibold">
                  {t("jobs:application.statusDeclined")}
                </span>
              )}
              {isOffered && (
                <span className="border-success/50 bg-success/15 text-success inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-semibold">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {t("jobs:application.statusOffered")}
                </span>
              )}
            </div>

            <h3 className="text-text mt-0.5 truncate text-base font-bold tracking-tight">
              {jobTitle}
            </h3>

            <div className="text-text-muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
              <span className="inline-flex items-center gap-1">
                <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {job.company}
              </span>
              <span className="text-money font-bold">
                ${job.salary}
                <span className="text-text-muted font-normal">
                  /{t("common.weekShort")}
                </span>
              </span>
            </div>
          </div>

          {/* HIRE CHANCE RING */}
          <div className="flex flex-col items-center gap-0.5">
            <ProgressRing
              percent={odds.hireChancePercent}
              size={52}
              strokeWidth={4.5}
              colorClass={getChanceColorClass(odds.hireChancePercent)}
              ariaLabel={t("jobs:application.hireChanceAria", {
                percent: odds.hireChancePercent,
              })}
            >
              <span
                className={`font-mono text-xs font-bold ${getChanceColorClass(odds.hireChancePercent)}`}
              >
                {odds.hireChancePercent}%
              </span>
            </ProgressRing>
            <span className="text-text-muted text-[10px] font-medium">
              {t("jobs:application.hireChanceShort")}
            </span>
          </div>
        </div>

        {/* COMPARISON CHIPS VS CURRENT JOB */}
        {hasComparisonChips && comparison && (
          <div
            className="flex flex-wrap items-center gap-1.5 text-xs"
            aria-label={t("jobs:comparison.ariaLabel")}
          >
            {comparison.salaryDelta !== 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${
                  comparison.salaryDelta > 0
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-error/40 bg-error/10 text-error"
                }`}
              >
                <DollarSign className="h-3 w-3" aria-hidden="true" />
                {comparison.salaryDelta > 0 ? "+" : "-"}$
                {Math.abs(comparison.salaryDelta)}/{t("common.weekShort")}
              </span>
            )}
            {comparison.focusStressDelta !== 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${
                  comparison.focusStressDelta < 0
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-error/40 bg-error/10 text-error"
                }`}
              >
                <Brain className="h-3 w-3" aria-hidden="true" />
                {comparison.focusStressDelta > 0 ? "+" : "-"}
                {Math.abs(comparison.focusStressDelta)}{" "}
                {t("jobs:comparison.stress")}
              </span>
            )}
            {comparison.energyCostDelta !== 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${
                  comparison.energyCostDelta < 0
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-warning/40 bg-warning/10 text-warning"
                }`}
              >
                <Zap className="h-3 w-3" aria-hidden="true" />
                {comparison.energyCostDelta > 0 ? "+" : "-"}
                {Math.abs(comparison.energyCostDelta)}{" "}
                {t("jobs:comparison.taskEnergy")}
              </span>
            )}
            {comparison.xpBonusDelta !== 0 && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold ${
                  comparison.xpBonusDelta > 0
                    ? "border-xp/40 bg-xp/10 text-xp"
                    : "border-border bg-surface-muted text-text-muted"
                }`}
              >
                <TrendingUp className="h-3 w-3" aria-hidden="true" />
                {comparison.xpBonusDelta > 0 ? "+" : "-"}
                {Number(Math.abs(comparison.xpBonusDelta).toFixed(2))}% XP
              </span>
            )}
          </div>
        )}

        {/* ACTION BAR: APPLY + BOOKMARK + EXPAND */}
        <div className="flex items-stretch gap-2">
          <Pressable
            type="button"
            disabled={isUnavailable || isSending}
            data-tour="apply-job"
            onClick={handleApply}
            className={`flex min-h-11 flex-1 items-center justify-center gap-2 px-4 py-2 text-sm font-bold ${
              isUnavailable || isSending
                ? "ui-button-secondary cursor-not-allowed"
                : isOffered
                  ? "ui-button-success cursor-pointer"
                  : "ui-button-primary cursor-pointer"
            }`}
          >
            {isSending && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {applyButtonLabel}
          </Pressable>

          <button
            className="ui-button-secondary flex min-h-11 min-w-11 cursor-pointer items-center justify-center p-2"
            type="button"
            onClick={handleBookmarkJob}
            aria-label={t("jobs:jobs.bookmarks")}
            aria-pressed={Boolean(job.isBookmarked)}
          >
            <Bookmark
              className="h-5 w-5"
              fill={job.isBookmarked ? "currentColor" : "transparent"}
            />
          </button>

          <button
            className="ui-button-secondary flex min-h-11 min-w-11 cursor-pointer items-center justify-center p-2"
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-label={
              isExpanded
                ? t("jobs:jobs.hideDetails")
                : t("jobs:jobs.showDetails")
            }
          >
            {isExpanded ? (
              <ChevronUp className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* EXPANDABLE DETAILS & REQUIREMENTS */}
      {isExpanded && (
        <div className="border-border border-t">
          {/* Skill Match & Applicants Strip */}
          <div className="border-border bg-surface/40 flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs">
            <span
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-semibold ${getChanceBadgeClasses(odds.skillMatchPercent)}`}
            >
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              {t("jobs:application.skillMatch")}: {odds.skillMatchPercent}%
            </span>
            <span className="text-text-muted inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {job.otherApplicants} {t("jobs:jobs.applicants")}
            </span>
          </div>

          {/* Cost / Benefit Grid */}
          <div className="divide-border border-border grid grid-cols-2 divide-x border-b">
            <div className="flex flex-col gap-2 p-3.5 text-xs">
              <p className="text-text-muted font-semibold tracking-wider uppercase">
                {t("jobs:jobs.weeklyCost")}
              </p>
              <div className="flex items-center justify-between gap-1 text-sm">
                <span className="text-focus-stat inline-flex items-center gap-1.5">
                  <Brain className="h-4 w-4" aria-hidden="true" />
                  {t("stats.focus")}
                </span>
                <span
                  className={`font-semibold ${job.statImpact.focus > 0 ? "text-error" : "text-success"}`}
                >
                  {job.statImpact.focus < 0 ? "+" : "-"}
                  {Math.abs(job.statImpact.focus)}
                </span>
              </div>
              <hr className="border-border" />
              <p className="text-text-muted font-semibold tracking-wider uppercase">
                {t("jobs:jobs.taskCost")}
              </p>
              <div className="flex items-center justify-between gap-1 text-sm">
                <span className="text-energy-stat inline-flex items-center gap-1.5">
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  {t("stats.energy")}
                </span>
                <span
                  className={`font-semibold ${job.statImpact.energy > 0 ? "text-error" : "text-success"}`}
                >
                  {job.statImpact.energy < 0 ? "+" : "-"}
                  {Math.abs(job.statImpact.energy)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 p-3.5 text-xs">
              <p className="text-text-muted font-semibold tracking-wider uppercase">
                {t("stats.xpBonus")}
              </p>
              {job.statImpact.learningSkills ? (
                <div className="text-xp flex items-center gap-1.5 text-sm font-semibold">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />+
                  {Number(job.statImpact.learningSkills.toFixed(2))}%
                </div>
              ) : (
                <span className="text-text-muted italic">
                  {t("stats.noBonus")}
                </span>
              )}

              {job.statImpact.softSkills ? (
                <div className="text-accent flex items-center gap-1.5 font-semibold">
                  <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  +{job.statImpact.softSkills} {t("stats.softSkills")}
                </div>
              ) : null}

              <hr className="border-border" />
              <p className="text-text-muted font-semibold tracking-wider uppercase">
                {t("jobs:jobs.contract")}
              </p>
              <div className="text-warning flex items-center gap-1.5 text-sm">
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isContract
                    ? t("jobs:jobs.contractWeeks", { weeks: job.duration })
                    : t("jobs:jobs.indefinite")}
                </span>
              </div>
            </div>
          </div>

          {/* Requirements */}
          <div className="flex flex-col gap-2 p-3.5">
            <h4 className="text-text text-xs font-semibold uppercase">
              {t("jobs:jobs.requirements")}
            </h4>
            <div className="ui-surface flex flex-col gap-2 p-2.5">
              <div className="border-border flex items-center justify-between border-b pb-1.5 text-xs">
                <span className="text-text-muted">
                  {t("jobs:jobs.minExperience")}
                </span>
                <span
                  className={
                    player.experience >= job.requirements.minExperience
                      ? "text-success font-semibold"
                      : "text-text"
                  }
                >
                  {t("jobs:jobs.contractWeeks", {
                    weeks: job.requirements.minExperience,
                  })}
                </span>
              </div>

              {job.requirements.minProgrammingSkills ? (
                <div className="border-border flex items-center justify-between border-b pb-1.5 text-xs">
                  <span className="text-text-muted">
                    {t("stats.programmingSkills")}
                  </span>
                  <span
                    className={
                      player.programmingSkills >=
                      job.requirements.minProgrammingSkills
                        ? "text-success font-semibold"
                        : "text-text"
                    }
                  >
                    {t("common.lv")}.{job.requirements.minProgrammingSkills}
                  </span>
                </div>
              ) : null}

              <ul className="flex flex-wrap gap-1.5">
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
        </div>
      )}

      {/* APPLY ROLL REVEAL / OFFER MODAL */}
      <ApplyRevealModal
        isOpen={isRevealModalOpen}
        job={job}
        currentJob={currentJob}
        outcome={revealOutcome}
        onClose={() => setIsRevealModalOpen(false)}
        onAcceptOffer={handleAcceptOffer}
        onDeclineOffer={handleDeclineOffer}
      />
    </article>
  );
};

export default JobOfferCard;
