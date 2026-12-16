import { useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Briefcase,
  GitBranch,
  GraduationCap,
  LogOut,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { RunLogEntry } from "../../gameEngine/interfaces/Persistence";
import { getPerkById } from "../../gameEngine/perks";
import { useReducedMotion } from "../motion/useReducedMotion";

interface RunLogTimelineProps {
  entries?: readonly RunLogEntry[];
  maxHeightClassName?: string;
}

function formatIdFallback(id: string): string {
  return id
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getEntryMeta(type: string) {
  switch (type) {
    case "job_started":
      return {
        icon: Briefcase,
        dotClass: "border-accent bg-accent/15 text-accent",
      };
    case "job_ended":
      return {
        icon: LogOut,
        dotClass: "border-error bg-error/15 text-error",
      };
    case "promotion":
      return {
        icon: TrendingUp,
        dotClass: "border-success bg-success/15 text-success",
      };
    case "course_completed":
      return {
        icon: GraduationCap,
        dotClass: "border-xp bg-xp/15 text-xp",
      };
    case "event_choice":
      return {
        icon: GitBranch,
        dotClass: "border-accent bg-accent/15 text-accent",
      };
    case "perk_taken":
      return {
        icon: Sparkles,
        dotClass: "border-xp bg-xp/15 text-xp",
      };
    case "warning":
      return {
        icon: AlertTriangle,
        dotClass: "border-warning bg-warning/15 text-warning",
      };
    default:
      return {
        icon: GitBranch,
        dotClass: "border-border bg-surface text-text-muted",
      };
  }
}

const DEFAULT_VISIBLE_ENTRIES = 8;

export const RunLogTimeline = ({ entries }: RunLogTimelineProps) => {
  const { t } = useTranslation(["career", "perks", "events"]);
  const reduceMotion = useReducedMotion();
  const [isExpanded, setIsExpanded] = useState(false);

  if (!entries || entries.length === 0) {
    return (
      <p className="text-text-muted text-xs">
        {t("career:runLog.empty")}
      </p>
    );
  }

  const hasMore = entries.length > DEFAULT_VISIBLE_ENTRIES;
  const visibleEntries =
    isExpanded || !hasMore ? entries : entries.slice(-DEFAULT_VISIBLE_ENTRIES);

  const formatEntryText = (entry: RunLogEntry): string => {
    switch (entry.type) {
      case "job_started": {
        const seniority = String(entry.seniority ?? "");
        const translatedSeniority = t(`career:seniorities.${seniority}`, {
          defaultValue: seniority,
        });
        return t("career:runLog.entries.job_started", {
          seniority: translatedSeniority,
          title: String(entry.title ?? ""),
          company: String(entry.company ?? ""),
        });
      }
      case "job_ended": {
        const reason = String(entry.reason ?? "quit");
        const company = String(entry.company ?? "");
        const key =
          reason === "fired"
            ? "career:runLog.entries.job_ended_fired"
            : reason === "contract_ended"
              ? "career:runLog.entries.job_ended_contract"
              : "career:runLog.entries.job_ended_quit";
        return t(key, { company });
      }
      case "promotion": {
        const seniority = String(entry.seniority ?? "");
        const translatedSeniority = t(`career:seniorities.${seniority}`, {
          defaultValue: seniority,
        });
        const key = entry.viaConversion
          ? "career:runLog.entries.promotion_conversion"
          : "career:runLog.entries.promotion";
        return t(key, {
          seniority: translatedSeniority,
          company: String(entry.company ?? ""),
        });
      }
      case "course_completed": {
        return t("career:runLog.entries.course_completed", {
          course: String(entry.courseTitle ?? ""),
        });
      }
      case "event_choice": {
        const eventId = String(entry.eventId ?? "");
        const choiceId = String(entry.choiceId ?? "");
        const eventTitle = t(`events:events.${eventId}.title`, {
          defaultValue: formatIdFallback(eventId),
        });
        const choiceLabel = t(
          `events:events.${eventId}.choices.${choiceId}.label`,
          { defaultValue: choiceId.toUpperCase() },
        );
        return t("career:runLog.entries.event_choice", {
          event: eventTitle,
          choice: choiceLabel,
        });
      }
      case "perk_taken": {
        const perkId = String(entry.perkId ?? "");
        const perk = getPerkById(perkId);
        const perkName = perk
          ? t(perk.nameKey)
          : formatIdFallback(perkId);
        const stacks = typeof entry.stacks === "number" ? entry.stacks : 1;
        return stacks > 1
          ? t("career:runLog.entries.perk_taken_stacked", {
              perk: perkName,
              stacks,
            })
          : t("career:runLog.entries.perk_taken", {
              perk: perkName,
            });
      }
      case "warning": {
        const kind = String(entry.kind ?? "burnout");
        const key =
          kind === "bankruptcy"
            ? "career:runLog.entries.warning_bankruptcy"
            : "career:runLog.entries.warning_burnout";
        return t(key);
      }
      default:
        return formatIdFallback(entry.type);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <ol className="border-border relative ml-2.5 flex flex-col gap-2.5 border-l pl-4 pr-1">
        {visibleEntries.map((entry, idx) => {
          const { icon: Icon, dotClass } = getEntryMeta(entry.type);
          return (
            <motion.li
              key={`${entry.week}-${entry.type}-${idx}`}
              className="relative flex flex-col gap-0.5 text-xs"
              initial={reduceMotion ? false : { opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.18, delay: Math.min(idx * 0.02, 0.3) }
              }
            >
              <span
                className={`absolute -left-[25px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full border ${dotClass}`}
                aria-hidden="true"
              >
                <Icon className="h-2.5 w-2.5" />
              </span>
              <span className="text-text leading-snug">
                <span className="text-text-muted font-mono font-semibold">
                  {t("career:runLog.weekPrefix", { week: entry.week })}
                </span>
                {" · "}
                {formatEntryText(entry)}
              </span>
            </motion.li>
          );
        })}
      </ol>
      {hasMore && (
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          className="ui-button-secondary min-h-11 w-full px-3 text-xs font-semibold"
        >
          {isExpanded
            ? t("career:runLog.showLess", { defaultValue: "Show less" })
            : t("career:runLog.showAll", {
                count: entries.length,
                defaultValue: `Show all (${entries.length})`,
              })}
        </button>
      )}
    </div>
  );
};

export default RunLogTimeline;
