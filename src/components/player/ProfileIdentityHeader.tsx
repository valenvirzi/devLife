import {
  ArrowBigUpDash,
  Calendar,
  Flag,
  Pencil,
  UserCheck,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { getCareerGoalById } from "../../gameEngine/careerLifecycle";
import { getXpForNextLevel } from "../../gameEngine/xpFormulas";
import { useGameStore } from "../../store/useGameStore";
import { useReducedMotion } from "../motion/useReducedMotion";

interface ProfileIdentityHeaderProps {
  onEditName: () => void;
  onOpenPerkDraft: () => void;
}

const RING_SIZE = 68;
const RING_STROKE = 5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const ProfileIdentityHeader = ({
  onEditName,
  onOpenPerkDraft,
}: ProfileIdentityHeaderProps) => {
  const { t } = useTranslation(["common", "career", "perks"]);
  const player = useGameStore((state) => state.player);
  const currentWeek = useGameStore((state) => state.currentWeek);
  const careerGoalId = useGameStore((state) => state.careerGoalId);
  const backgroundId = useGameStore((state) => state.backgroundId);
  const reduceMotion = useReducedMotion();

  const xpForNext = getXpForNextLevel(player.level);
  const xpRatio = xpForNext > 0 ? Math.min(1, Math.max(0, player.currentXp / xpForNext)) : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - xpRatio);
  const goal = getCareerGoalById(careerGoalId);

  return (
    <section className="ui-card flex flex-col gap-3 p-4">
      <div className="flex items-center gap-4">
        {/* Level Ring */}
        <div
          className="relative flex shrink-0 items-center justify-center"
          style={{ width: RING_SIZE, height: RING_SIZE }}
          role="img"
          aria-label={`${t("feedback.level", { level: player.level })} · ${t("profile.xpProgress", { current: Math.floor(player.currentXp), max: xpForNext })}`}
        >
          <svg
            width={RING_SIZE}
            height={RING_SIZE}
            className="-rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={RING_STROKE}
              className="text-border"
            />
            <circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={RING_STROKE}
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="text-xp transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-text-muted text-[10px] font-semibold uppercase">
              Lv
            </span>
            <span className="text-text font-mono text-lg leading-none font-black">
              {player.level}
            </span>
          </div>
        </div>

        {/* Identity details */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEditName}
              aria-label={t("profile.editNameAria")}
              className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-md px-1 -mx-1 text-left focus-visible:outline-2 focus-visible:outline-accent"
            >
              <h1 className="text-text truncate text-2xl font-bold">
                {player.name}
              </h1>
              <Pencil className="text-text-muted h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="bg-surface border-border text-text-muted inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium">
              <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
              {t("profile.weekBadge", { week: currentWeek })}
            </span>

            {backgroundId && (
              <span className="bg-surface border-border text-text inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium">
                <UserCheck className="text-accent h-3 w-3 shrink-0" aria-hidden="true" />
                {t(`career:setup.backgrounds.${backgroundId}.name`, {
                  defaultValue: backgroundId,
                })}
              </span>
            )}

            {goal && (
              <span className="bg-surface border-border text-text inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium">
                <Flag className="text-primary h-3 w-3 shrink-0" aria-hidden="true" />
                {t(goal.titleKey)}
              </span>
            )}
          </div>

          <p className="text-text-muted font-mono text-xs">
            {t("profile.xpProgress", {
              current: Math.floor(player.currentXp),
              max: xpForNext,
            })}
          </p>
        </div>
      </div>

      {player.pendingUpgrades > 0 && (
        <button
          type="button"
          onClick={onOpenPerkDraft}
          aria-label={t("perks:header.claimUpgradeAria", {
            count: player.pendingUpgrades,
          })}
          className={`ui-button-primary flex cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold ${
            reduceMotion ? "" : "ui-shimmer"
          }`}
        >
          <ArrowBigUpDash className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("profile.claimUpgrade", { count: player.pendingUpgrades })}
        </button>
      )}
    </section>
  );
};

export default ProfileIdentityHeader;
