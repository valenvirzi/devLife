import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Job } from "../../gameEngine/interfaces/Job";
import type { ApplicationGap } from "../../gameEngine/jobApplications";
import { resolveCourseTrackForGap } from "../../gameEngine/jobComparison";
import { Modal } from "../modals";
import { useReducedMotion } from "../motion/useReducedMotion";

export interface ApplyRevealOutcome {
  accepted: boolean;
  hireChancePercent: number;
  focusPenalty?: number;
  biggestGap?: ApplicationGap;
}

interface ApplyRevealModalProps {
  isOpen: boolean;
  job: Job;
  currentJob: Job | null;
  outcome: ApplyRevealOutcome | null;
  onClose: () => void;
  onAcceptOffer: () => void;
  onDeclineOffer: () => void;
}

const DIAL_REVEAL_MS = 850;

const ApplyRevealModal = ({
  isOpen,
  job,
  currentJob,
  outcome,
  onClose,
  onAcceptOffer,
  onDeclineOffer,
}: ApplyRevealModalProps) => {
  const { t } = useTranslation(["common", "jobs"]);
  const reducedMotion = useReducedMotion();
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    if (!isOpen || !outcome) {
      setSettled(false);
      return;
    }

    if (reducedMotion) {
      setSettled(true);
      return;
    }

    setSettled(false);
    const timer = window.setTimeout(() => {
      setSettled(true);
    }, DIAL_REVEAL_MS);

    return () => window.clearTimeout(timer);
  }, [isOpen, outcome, reducedMotion]);

  if (!outcome) return null;

  const chance = Math.max(0, Math.min(100, outcome.hireChancePercent));
  // Semi-circle dial: -90deg (left, 0%) to +90deg (right, 100%).
  // Green zone spans 0..chance%. Land needle clearly inside green if accepted, or outside if rejected.
  const targetPercent = outcome.accepted
    ? Math.max(4, Math.min(chance - 4, chance * 0.55))
    : Math.min(96, Math.max(chance + 6, chance + (100 - chance) * 0.55));
  const needleAngle = -90 + (targetPercent / 100) * 180;
  const startAngle = -90;
  const currentAngle = settled || reducedMotion ? needleAngle : startAngle;

  // Semi-circle arc math (radius 70, center 90, 90)
  const radius = 70;
  const semiCircumference = Math.PI * radius;
  const greenLength = (chance / 100) * semiCircumference;
  const redLength = semiCircumference - greenLength;

  const isReplacingCurrentJob = !!currentJob && currentJob.id !== job.id;
  const jobTitle = job.titleKey
    ? t(job.titleKey, { ...job.titleParams, defaultValue: job.title })
    : job.title;
  const seniorityLabel = t(`jobs:templates.levels.${job.seniorityLevel}`, {
    defaultValue: job.seniorityLevel,
  });

  const formatGapLabel = (gap: ApplicationGap): string => {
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
      case "skill":
        return t("jobs:application.gapSkill", {
          skill: t(`skills.${gap.skillKey ?? ""}`, {
            defaultValue: gap.skillKey ?? "",
          }),
          current: gap.current,
          required: gap.required,
        });
      case "competition":
        return t("jobs:application.gapCompetition", {
          applicants: gap.current,
        });
      case "softSkills":
        return t("jobs:application.gapSoftSkills", {
          current: gap.current,
        });
    }
  };

  const courseTarget =
    !outcome.accepted && outcome.biggestGap
      ? resolveCourseTrackForGap(outcome.biggestGap)
      : null;

  const modalTitle = !settled
    ? t("jobs:application.rollingTitle")
    : outcome.accepted
      ? t("jobs:application.offerModalTitle")
      : t("jobs:application.rejectedModalTitle");

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} size="sm">
      <div className="flex flex-col items-center gap-4">
        {/* Semi-circular Hire Roll Dial */}
        <div className="flex flex-col items-center gap-1">
          <div className="relative h-[108px] w-[180px]">
            <svg
              viewBox="0 0 180 105"
              className="h-full w-full overflow-visible"
              role="img"
              aria-label={t("jobs:application.hireChanceAria", {
                percent: chance,
              })}
            >
              {/* Full semi-circle background (rejected zone) */}
              <path
                d="M 20 90 A 70 70 0 0 1 160 90"
                fill="none"
                stroke="currentColor"
                strokeWidth="14"
                strokeLinecap="round"
                className="text-error/30"
              />
              {/* Green hired zone */}
              {chance > 0 && (
                <path
                  d="M 20 90 A 70 70 0 0 1 160 90"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={`${greenLength} ${redLength + 10}`}
                  className="text-success"
                />
              )}
              {/* Needle */}
              <g
                style={{
                  transform: `rotate(${currentAngle}deg)`,
                  transformOrigin: "90px 90px",
                  transition: reducedMotion
                    ? "none"
                    : `transform ${DIAL_REVEAL_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                }}
              >
                <line
                  x1="90"
                  y1="90"
                  x2="90"
                  y2="26"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  className="text-text"
                />
                <circle
                  cx="90"
                  cy="90"
                  r="6"
                  fill="currentColor"
                  className="text-text"
                />
              </g>
            </svg>
          </div>
          <div className="text-text-muted flex w-full items-center justify-between px-2 text-xs font-semibold">
            <span className="text-success">
              {t("jobs:application.dialHired")} ({chance}%)
            </span>
            <span className="text-error">
              {t("jobs:application.dialRejected")}
            </span>
          </div>
        </div>

        {/* Result content */}
        {!settled ? (
          <p className="text-text-muted text-center text-sm">
            {t("jobs:application.rollingMessage", { company: job.company })}
          </p>
        ) : outcome.accepted ? (
          <div className="flex w-full flex-col gap-3">
            <div className="border-success/40 bg-success/10 flex items-start gap-2.5 rounded-md border p-3">
              <Award className="text-success mt-0.5 h-5 w-5 shrink-0" />
              <p className="text-text text-sm">
                {t("jobs:application.offerModalMessage", {
                  company: job.company,
                  seniority: seniorityLabel,
                  title: jobTitle,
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

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onDeclineOffer}
                className="ui-button-secondary min-h-11 cursor-pointer px-4 py-2 text-sm font-semibold"
              >
                {t("jobs:application.declineOffer")}
              </button>
              <button
                type="button"
                onClick={onAcceptOffer}
                className="ui-button-success inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-4 py-2 text-sm font-semibold"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {isReplacingCurrentJob
                  ? t("jobs:application.switchJobConfirm")
                  : t("jobs:application.acceptOffer")}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-col gap-3">
            <div className="border-error/40 bg-error/10 flex items-start gap-2.5 rounded-md border p-3">
              <XCircle className="text-error mt-0.5 h-5 w-5 shrink-0" />
              <div className="flex flex-col gap-1 text-sm">
                <p className="text-text font-medium">
                  {t("jobs:application.rejectedModalMessage", {
                    company: job.company,
                  })}
                </p>
                {outcome.focusPenalty && outcome.focusPenalty > 0 ? (
                  <p className="text-error inline-flex items-center gap-1 text-xs font-semibold">
                    <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                    -{outcome.focusPenalty} {t("stats.focus")}
                  </p>
                ) : null}
              </div>
            </div>

            {outcome.biggestGap && (
              <div className="ui-surface flex flex-col gap-2 p-3">
                <span className="text-text-muted text-xs font-semibold uppercase">
                  {t("jobs:application.biggestGapLabel")}
                </span>
                <p className="text-text text-sm font-bold">
                  {formatGapLabel(outcome.biggestGap)}
                </p>
                {courseTarget && (
                  <Link
                    to="/courses"
                    search={{
                      family: courseTarget.family,
                      tech: courseTarget.tech,
                    }}
                    onClick={onClose}
                    className="ui-button-primary mt-1 inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 text-sm font-semibold"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    {t("jobs:application.findCourse")}
                  </Link>
                )}
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onClose}
                className="ui-button-secondary min-h-11 cursor-pointer px-4 py-2 text-sm font-semibold"
              >
                {t("common.close")}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default ApplyRevealModal;
