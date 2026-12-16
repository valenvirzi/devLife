import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowBigUpDash,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  buildWeeklyAgenda,
  type AgendaAction,
  type AgendaItem,
} from "../../gameEngine/weeklyAgenda";
import { useGameStore } from "../../store/useGameStore";
import FocusButton from "../minigames/FocusButton";
import { Pressable } from "../motion/Pressable";

type TFn = (key: string, options?: Record<string, unknown>) => string;

/** One inline action button. Each calls the store action its home screen uses. */
function ActionButton({
  action,
  energyCost,
  onRun,
}: {
  action: AgendaAction;
  energyCost?: number;
  onRun: () => void;
}) {
  const { t } = useTranslation();
  const variant =
    action.kind === "crunch" ? "ui-button-secondary" : action.kind === "claim" ? "ui-button-success" : "ui-button-primary";
  const reason =
    !action.enabled && energyCost !== undefined
      ? t("agenda.needsEnergy", { cost: energyCost })
      : undefined;
  return (
    <Pressable
      type="button"
      className={`${variant} flex min-w-0 flex-1 items-center justify-center gap-1.5 px-3 text-xs font-bold ${action.enabled ? "cursor-pointer" : ""}`}
      disabled={!action.enabled}
      title={reason}
      onClick={onRun}
    >
      <span className="truncate">{reason ?? t(`agenda.action.${action.kind}`)}</span>
      {action.enabled && action.kind === "work" && energyCost !== undefined && (
        <span className="flex items-center gap-0.5 font-medium">
          <Zap className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
          {energyCost}
        </span>
      )}
    </Pressable>
  );
}

function itemIcon(item: AgendaItem): ReactNode {
  const cls = "h-4 w-4 shrink-0";
  switch (item.type) {
    case "warning":
      return <AlertTriangle className={`${cls} text-warning`} aria-hidden="true" />;
    case "jobTask":
      return <Briefcase className={`${cls} text-primary`} aria-hidden="true" />;
    case "finalProject":
      return <GraduationCap className={`${cls} text-primary`} aria-hidden="true" />;
    case "pendingUpgrade":
      return <Sparkles className={`${cls} text-accent`} aria-hidden="true" />;
    case "promotionReady":
      return <ArrowBigUpDash className={`${cls} text-success`} aria-hidden="true" />;
    case "jobSearch":
      return <Search className={`${cls} text-text-muted`} aria-hidden="true" />;
  }
}

function itemText(item: AgendaItem, t: TFn): string {
  switch (item.type) {
    case "warning":
      return t(`agenda.warning.${item.id}`, { weeks: item.weeks, limit: item.limit });
    case "jobTask":
    case "finalProject": {
      const name = item.nameKey ? t(item.nameKey, { defaultValue: item.name }) : item.name;
      if (item.complete) return t("agenda.complete", { name });
      return t(`agenda.${item.type}`, {
        name,
        count: item.weeksLeft,
        sessions: item.sessionsLeft,
        percent: item.percent,
      });
    }
    case "pendingUpgrade":
      return t("agenda.pendingUpgrade", { count: item.count });
    case "promotionReady":
      return t("agenda.promotionReady", { title: item.nextTitle });
    case "jobSearch":
      return t(item.searchesLeft > 0 ? "agenda.jobSearch" : "agenda.jobSearchNone", {
        count: item.searchesLeft,
      });
  }
}

const AgendaCard = () => {
  const { t } = useTranslation(["common", "jobs", "courses", "perks", "errors"]);
  const store = useGameStore();
  const {
    player,
    addProgressToCurrentJobTask,
    crunchCurrentJobTask,
    claimJobTaskRewards,
    addProgressToCurrentCourseFinalProject,
    crunchCurrentCourseFinalProject,
    claimCompletedCourseRewards,
    openPerkDraftModal,
    requestPromotion,
    updateJobSearchResults,
  } = store;

  // A cheap pure function of the store state, so it is rebuilt every render.
  const items = buildWeeklyAgenda(store);

  const run = (item: AgendaItem, kind: AgendaAction["kind"]) => {
    switch (kind) {
      case "work":
        return item.type === "jobTask"
          ? addProgressToCurrentJobTask()
          : addProgressToCurrentCourseFinalProject(0);
      case "crunch":
        return item.type === "jobTask"
          ? crunchCurrentJobTask()
          : crunchCurrentCourseFinalProject();
      case "claim":
        return item.type === "jobTask"
          ? claimJobTaskRewards()
          : claimCompletedCourseRewards();
      case "draft":
        return openPerkDraftModal();
      case "request":
        return requestPromotion();
      case "search":
        return updateJobSearchResults(player);
    }
  };

  return (
    <section
      className="ui-card flex flex-col gap-3 p-3.5"
      aria-labelledby="agenda-title"
    >
      <div className="flex items-center justify-between">
        <h2
          id="agenda-title"
          className="text-text-muted text-xs font-semibold tracking-wider uppercase"
        >
          {t("agenda.title")}
        </h2>
        {items.length > 0 && (
          <span className="text-text-muted text-xs font-bold">{items.length}</span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-1 py-3 text-center">
          <CheckCircle2 className="text-success h-8 w-8" aria-hidden="true" />
          <p className="text-text font-semibold">{t("agenda.empty.title")}</p>
          <p className="text-text-muted text-xs">{t("agenda.empty.body")}</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const energyCost =
              item.type === "jobTask" || item.type === "finalProject"
                ? item.energyCost
                : undefined;
            return (
              <li key={item.id} className="ui-surface flex flex-col gap-2 p-2.5">
                <div className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5">{itemIcon(item)}</span>
                  <span className="text-text min-w-0 text-pretty">
                    {itemText(item, t as unknown as TFn)}
                  </span>
                </div>
                {item.actions.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    {item.actions.map((action) => {
                      if (action.kind === "focus") {
                        return (
                          <FocusButton
                            key="focus"
                            context={item.type === "jobTask" ? "jobTask" : "finalProject"}
                          />
                        );
                      }
                      if (action.kind === "browse") {
                        return (
                          <Link
                            key="browse"
                            to="/job"
                            className="ui-button-primary flex flex-1 items-center justify-center px-3 text-xs font-bold"
                          >
                            {t("agenda.action.browse")}
                          </Link>
                        );
                      }
                      return (
                        <ActionButton
                          key={action.kind}
                          action={action}
                          energyCost={energyCost}
                          onRun={() => run(item, action.kind)}
                        />
                      );
                    })}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default AgendaCard;
