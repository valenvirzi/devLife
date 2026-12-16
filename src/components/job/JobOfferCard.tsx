import { useState } from "react";
import {
  Award,
  Bookmark,
  Brain,
  Briefcase,
  CheckCircle2,
  Clock,
  MessageSquare,
  Percent,
  Target,
  TrendingUp,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { getSortedJobRequirements } from "../../gameEngine/getSortedJobRequirements";
import type { Job } from "../../gameEngine/interfaces/Job";
import {
  calculateJobApplicationOdds,
  type ApplicationGap,
} from "../../gameEngine/jobApplications";
import { useGameStore } from "../../store/useGameStore";
import { toast } from "../../store/useToastStore";
import { Modal } from "../modals";
import RemoteTag from "../RemoteTag";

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
      className={`flex items-center justify-between rounded border px-2 py-1 text-xs ${isMet ? "border-success/50 bg-success/15" : "border-border bg-background"}`}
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
    applyToJob,
    acceptJobOffer,
    declineJobOffer,
    toggleBookmarkJob,
  } = useGameStore();
  const { t } = useTranslation();
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false);

  const requirementsList = getSortedJobRequirements(player, job.requirements);
  const odds = calculateJobApplicationOdds(player, job);

  const formatGapMessage = (gap: ApplicationGap): string => {
    switch (gap.kind) {
      case "experience":
        return t("jobs:application.gapExperience", {
          current: gap.current,
          required: gap.required,
        });
      case "programmingSkills":
        return t("jobs:application.gapProgramming", {
          current: gap.current,
          required: gap.required,
        });
      case "skill": {
        const skillName = gap.skillKey
          ? t(`skills.${gap.skillKey}`, { defaultValue: gap.skillKey })
          : "";
        return t("jobs:application.gapSkill", {
          skill: skillName,
          current: gap.current,
          required: gap.required,
        });
      }
      case "competition":
        return t("jobs:application.gapCompetition", {
          applicants: gap.current,
        });
      case "softSkills":
      default:
        return t("jobs:application.gapSoftSkills", {
          current: gap.current,
        });
    }
  };

  const handleApply = () => {
    if (job.applicationStatus === "offered") {
      setIsOfferModalOpen(true);
      return;
    }

    const result = applyToJob(job.id);
    if (!result.success) {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
      return;
    }

    if (result.accepted) {
      setIsOfferModalOpen(true);
    } else {
      const gapText = formatGapMessage(result.biggestGap);
      toast.warning(
        t("jobs:application.rejectedToast", {
          company: job.company,
          focusLoss: result.focusPenalty,
          gap: gapText,
        }),
      );
    }
  };

  const handleAcceptOffer = () => {
    setIsOfferModalOpen(false);
    const result = acceptJobOffer(job.id);
    if (result.success) {
      toast.success(
        t("jobs:application.acceptedToast", {
          seniority: t(`jobs:templates.levels.${job.seniorityLevel}`, {
            defaultValue: job.seniorityLevel,
          }),
          title: job.titleKey
            ? t(job.titleKey, {
                ...job.titleParams,
                defaultValue: job.title,
              })
            : job.title,
          company: job.company,
        }),
      );
    } else {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
    }
  };

  const handleDeclineOffer = () => {
    setIsOfferModalOpen(false);
    const result = declineJobOffer(job.id);
    if (result.success) {
      toast.info(t("jobs:application.declinedToast", { company: job.company }));
    }
  };

  const handleBookmarkJob = () => {
    const result = toggleBookmarkJob(job.id);
    if (!result.success) {
      toast.error(t(`errors:${result.error ?? "unknown"}`));
    }
  };

  const isContract = !!job.duration;
  const isRejected = job.applicationStatus === "rejected";
  const isDeclined = job.applicationStatus === "declined";
  const isOffered = job.applicationStatus === "offered";
  const isUnavailable = isRejected || isDeclined;
  const isReplacingCurrentJob = !!currentJob && currentJob.id !== job.id;

  const applyButtonLabel = isRejected
    ? t("jobs:application.statusRejected")
    : isDeclined
      ? t("jobs:application.statusDeclined")
      : isOffered
        ? t("jobs:application.reviewOffer")
        : t("jobs:jobs.applyButton");

  return (
    <div
      className={`ui-card relative w-full max-w-md overflow-hidden font-sans ${isUnavailable ? "opacity-80" : ""}`}
    >
      {/* 1. HEADER: Role & Company */}
      <div className="border-border border-b px-4 py-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-start justify-between text-lg">
            <div className="flex items-center gap-2">
              <span className="text-text-muted font-medium">
                {t(`jobs:templates.levels.${job.seniorityLevel}`, {
                  defaultValue: job.seniorityLevel,
                })}
              </span>
              {isRejected && (
                <span className="border-error/50 bg-error/15 text-error inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-semibold">
                  <XCircle className="h-3 w-3" />
                  {t("jobs:application.statusRejected")}
                </span>
              )}
              {isDeclined && (
                <span className="ui-surface text-text-muted inline-flex items-center gap-1 px-1.5 py-0.5 text-xs font-semibold">
                  {t("jobs:application.statusDeclined")}
                </span>
              )}
              {isOffered && (
                <span className="border-success/50 bg-success/15 text-success inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs font-semibold">
                  <CheckCircle2 className="h-3 w-3" />
                  {t("jobs:application.statusOffered")}
                </span>
              )}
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
            {job.titleKey
              ? t(job.titleKey, {
                  ...job.titleParams,
                  defaultValue: job.title,
                })
              : job.title}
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

      {/* 1.5 MATCH & HIRE ODDS STRIP */}
      <div className="border-border bg-surface/40 grid grid-cols-2 gap-2 border-b px-4 py-2.5 text-xs">
        <div
          className={`flex items-center justify-between rounded border px-2.5 py-1.5 ${getChanceBadgeClasses(odds.skillMatchPercent)}`}
        >
          <span className="flex items-center gap-1 font-medium">
            <Target className="h-3.5 w-3.5" />
            {t("jobs:application.skillMatch")}
          </span>
          <span className="font-mono font-bold">{odds.skillMatchPercent}%</span>
        </div>
        <div
          className={`flex items-center justify-between rounded border px-2.5 py-1.5 ${getChanceBadgeClasses(odds.hireChancePercent)}`}
        >
          <span className="flex items-center gap-1 font-medium">
            <Percent className="h-3.5 w-3.5" />
            {t("jobs:application.hireChance")}
          </span>
          <span className="font-mono font-bold">{odds.hireChancePercent}%</span>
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
              <span>{t("stats.focus")}</span>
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

          {job.statImpact.softSkills ? (
            <div className="flex items-center gap-2 text-xs">
              <MessageSquare className="text-accent h-3.5 w-3.5 shrink-0" />
              <span className="text-accent font-semibold">
                +{job.statImpact.softSkills} {t("stats.softSkills")}
              </span>
            </div>
          ) : null}

          <hr className="border-border" />
          <div className="flex flex-col gap-1">
            <p className="text-text-muted text-xs font-semibold tracking-wider uppercase">
              {t("jobs:jobs.contract")}
            </p>
            <div className="text-warning flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4" />
              <span>
                {isContract
                  ? t("jobs:jobs.contractWeeks", { weeks: job.duration })
                  : t("jobs:jobs.indefinite")}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* 3. REQUIREMENTS */}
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

          <div className="ui-surface flex flex-col gap-2 p-2">
            {/* Min Experience */}
            <div className="border-border flex items-center justify-between border-b pb-2 text-sm">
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

            {/* Min Programming Skills */}
            {job.requirements.minProgrammingSkills ? (
              <div className="border-border flex items-center justify-between border-b pb-2 text-sm">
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
            type="button"
            disabled={isUnavailable}
            onClick={handleApply}
            className={`flex w-full items-center justify-center gap-2 px-4 py-3 font-bold ${
              isUnavailable
                ? "ui-button-secondary cursor-not-allowed"
                : isOffered
                  ? "ui-button-success cursor-pointer"
                  : "ui-button-primary cursor-pointer"
            }`}
          >
            {applyButtonLabel}
          </button>
          <button
            className="ui-button-secondary flex aspect-square h-fit min-w-12 cursor-pointer items-center justify-center p-2"
            type="button"
            onClick={handleBookmarkJob}
            aria-label={t("jobs:jobs.bookmarks")}
          >
            <Bookmark
              className="h-8 w-8"
              fill={job.isBookmarked ? "currentColor" : "transparent"}
            />
          </button>
        </div>
      </div>

      {/* OFFER CONFIRMATION MODAL */}
      <Modal
        isOpen={isOfferModalOpen}
        onClose={() => setIsOfferModalOpen(false)}
        title={t("jobs:application.offerModalTitle")}
        size="sm"
      >
        <div className="flex flex-col gap-3">
          <div className="border-success/40 bg-success/10 flex items-start gap-2.5 rounded-md border p-3">
            <Award className="text-success mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-text text-sm">
              {t("jobs:application.offerModalMessage", {
                company: job.company,
                seniority: t(
                  `jobs:templates.levels.${job.seniorityLevel}`,
                  { defaultValue: job.seniorityLevel },
                ),
                title: job.titleKey
                  ? t(job.titleKey, {
                      ...job.titleParams,
                      defaultValue: job.title,
                    })
                  : job.title,
                salary: job.salary,
              })}
            </p>
          </div>

          {isReplacingCurrentJob && currentJob && (
            <div className="border-warning/50 bg-warning/15 text-text rounded-md border p-3 text-xs">
              <p className="font-semibold">
                {t("jobs:application.offerQuitWarning", {
                  currentSeniority: t(
                    `jobs:templates.levels.${currentJob.seniorityLevel}`,
                    { defaultValue: currentJob.seniorityLevel },
                  ),
                  currentTitle: currentJob.titleKey
                    ? t(currentJob.titleKey, {
                        ...currentJob.titleParams,
                        defaultValue: currentJob.title,
                      })
                    : currentJob.title,
                  currentCompany: currentJob.company,
                })}
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleDeclineOffer}
              className="ui-button-secondary cursor-pointer px-4 py-2 text-sm font-semibold"
            >
              {t("jobs:application.declineOffer")}
            </button>
            <button
              type="button"
              onClick={handleAcceptOffer}
              className="ui-button-success cursor-pointer px-4 py-2 text-sm font-semibold"
            >
              {isReplacingCurrentJob
                ? t("jobs:application.switchJobConfirm")
                : t("jobs:application.acceptOffer")}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default JobOfferCard;
