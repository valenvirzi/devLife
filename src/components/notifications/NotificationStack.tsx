import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { motion, type PanInfo } from "motion/react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Sparkles,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { skillLabel } from "../../feedback/feedbackMap";
import {
  selectVisibleNotifications,
  useNotificationStore,
  type Notification,
  type NotificationChip,
  type NotificationVariant,
} from "../../feedback/notifications";
import { useGameStore } from "../../store/useGameStore";
import { useReducedMotion } from "../motion/useReducedMotion";

const VARIANT_STYLE: Record<NotificationVariant, { icon: LucideIcon; color: string }> = {
  success: { icon: CheckCircle2, color: "var(--color-success)" },
  info: { icon: Info, color: "var(--color-accent)" },
  warning: { icon: AlertTriangle, color: "var(--color-warning)" },
  danger: { icon: XCircle, color: "var(--color-error)" },
  reward: { icon: Sparkles, color: "var(--color-xp)" },
};

const SWIPE_DISMISS_DISTANCE = 80;
const SWIPE_UP_DISTANCE = 40;
const EASE_OUT = [0.2, 0.8, 0.2, 1] as const;

type TranslateFn = (key: string, options?: Record<string, unknown>) => string;

/** Text and colour for one stat chip: "+45 XP", "−$340", "+1 Programming". */
function formatChip(chip: NotificationChip, t: TranslateFn): { text: string; className: string } {
  const sign = chip.amount >= 0 ? "+" : "−";
  const absolute = Math.abs(chip.amount);
  switch (chip.type) {
    case "money":
      return { text: `${sign}$${absolute}`, className: "text-money" };
    case "xp":
      return { text: `${sign}${absolute} ${t("common:stats.xp")}`, className: "text-xp" };
    case "energy":
      return { text: `${sign}${absolute} ${t("common:stats.energy")}`, className: "text-energy-stat" };
    case "focus":
      return { text: `${sign}${absolute} ${t("common:stats.focus")}`, className: "text-focus-stat" };
    case "progress":
      return { text: `${sign}${absolute} ${t("common:notifications.progress")}`, className: "text-xp" };
    case "skill":
      return { text: `${sign}${absolute} ${skillLabel(chip.skill)}`, className: "text-primary" };
  }
}

/** The text a screen reader hears for a notification: title, then its chips. */
function announcementFor(notification: Notification, t: TranslateFn): string {
  const chips = (notification.chips ?? []).map((chip) => formatChip(chip, t).text);
  return [notification.title, ...chips].join(", ");
}

/** Top-centre, just under the sticky header; re-measured when the header resizes. */
function useNotificationTop(runStatus: string): number {
  const [top, setTop] = useState(16);

  useEffect(() => {
    const header = document.querySelector("header");
    if (!header) {
      setTop(16);
      return;
    }
    const update = () => setTop(Math.round(header.getBoundingClientRect().bottom) + 8);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(header);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [runStatus]);

  return top;
}

function NotificationPill({
  notification,
  reduceMotion,
}: {
  notification: Notification;
  reduceMotion: boolean;
}) {
  const { t } = useTranslation();
  const pauseNotification = useNotificationStore((state) => state.pauseNotification);
  const resumeNotification = useNotificationStore((state) => state.resumeNotification);
  const removeNotification = useNotificationStore((state) => state.removeNotification);

  const { icon: Icon, color } = VARIANT_STYLE[notification.variant];
  const paused = notification.pausedAt !== undefined;
  const hasCountdown = Number.isFinite(notification.durationMs);
  const isReward = notification.variant === "reward";
  // Snapshot how much of the countdown already elapsed before this pill mounted
  // (e.g. if it was partially shown, then covered by a newer notification).
  const [countdownSeed, setCountdownSeed] = useState(() => ({
    createdAt: notification.createdAt,
    elapsedMs: hasCountdown
      ? Math.max(
          0,
          notification.durationMs -
            Math.max(
              0,
              notification.expiresAt - (notification.pausedAt ?? Date.now()),
            ),
        )
      : 0,
  }));
  if (countdownSeed.createdAt !== notification.createdAt) {
    setCountdownSeed({ createdAt: notification.createdAt, elapsedMs: 0 });
  }

  const dismiss = () => removeNotification(notification.id);

  const handleDragEnd = (_event: unknown, info: PanInfo) => {
    const swipedSideways = Math.abs(info.offset.x) > SWIPE_DISMISS_DISTANCE;
    const swipedUp = info.offset.y < -SWIPE_UP_DISTANCE;
    if (swipedSideways || swipedUp) dismiss();
  };

  return (
    <motion.div
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={{ duration: reduceMotion ? 0.12 : 0.2, ease: EASE_OUT }}
      drag
      dragSnapToOrigin
      dragElastic={0.35}
      onDragEnd={handleDragEnd}
      onPointerEnter={() => pauseNotification(notification.id)}
      onPointerLeave={() => resumeNotification(notification.id)}
      onPointerDown={() => pauseNotification(notification.id)}
      onFocus={() => pauseNotification(notification.id)}
      onBlur={() => resumeNotification(notification.id)}
      className={`notif-solid text-text border-border shadow-card relative flex w-full items-start gap-3 overflow-hidden rounded-card border p-3 pointer-events-auto ${
        isReward && !reduceMotion ? "notif-shimmer" : ""
      }`}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
        style={{
          color,
          backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`,
        }}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {notification.title}
          {notification.count > 1 && (
            <span className="text-text-muted ml-1.5 tabular-nums">×{notification.count}</span>
          )}
        </p>
        {notification.chips && notification.chips.length > 0 && (
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {notification.chips.map((chip, index) => {
              const formatted = formatChip(chip, t);
              return (
                <li
                  key={index}
                  className={`bg-background rounded-pill px-2 py-0.5 text-xs font-semibold tabular-nums ${formatted.className}`}
                >
                  {formatted.text}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {notification.action && (
        <button
          type="button"
          onClick={() => {
            notification.action?.onClick();
            dismiss();
          }}
          className="text-accent hover:text-text min-h-11 cursor-pointer self-center rounded-button px-2 py-1 text-sm font-semibold transition-colors"
        >
          {notification.action.label}
        </button>
      )}

      <button
        type="button"
        onClick={dismiss}
        aria-label={t("common:notifications.dismiss")}
        className="text-text-muted hover:text-text -m-2 flex min-h-11 min-w-11 cursor-pointer items-center justify-center self-start transition-colors"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>

      {hasCountdown && (
        <div
          key={notification.createdAt}
          aria-hidden
          className="notif-countdown"
          style={{
            backgroundColor: color,
            animationDuration: `${notification.durationMs}ms`,
            animationDelay: `-${countdownSeed.elapsedMs}ms`,
            animationPlayState: paused ? "paused" : "running",
          }}
        />
      )}
    </motion.div>
  );
}

/**
 * Notification pills: top-centre, max three visible as a stacked deck, tap the
 * deck to expand. Feeds two live regions (polite and assertive) for screen readers.
 */
export default function NotificationStack() {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const runStatus = useGameStore((state) => state.runStatus);
  const notifications = useNotificationStore((state) => state.notifications);
  const expanded = useNotificationStore((state) => state.expanded);
  const toggleExpanded = useNotificationStore((state) => state.toggleExpanded);
  const pruneExpired = useNotificationStore((state) => state.pruneExpired);
  const top = useNotificationTop(runStatus);

  useEffect(() => {
    if (notifications.length === 0) return;
    const interval = window.setInterval(() => pruneExpired(), 200);
    return () => window.clearInterval(interval);
  }, [notifications.length, pruneExpired]);

  const newestFirst = [...notifications].reverse();
  const politeNewest = newestFirst.find((item) => item.variant !== "danger");
  const dangerNewest = newestFirst.find((item) => item.variant === "danger");
  const visible = selectVisibleNotifications(notifications, expanded);
  const [front, ...behind] = visible;

  return createPortal(
    <div
      role="region"
      aria-label={t("common:notifications.region")}
      className="pointer-events-none fixed inset-x-2 z-50 mx-auto flex max-w-[420px] flex-col gap-2"
      style={{ top }}
    >
      <div role="status" aria-live="polite" className="sr-only">
        {politeNewest ? announcementFor(politeNewest, t) : ""}
      </div>
      <div role="alert" aria-live="assertive" className="sr-only">
        {dangerNewest ? announcementFor(dangerNewest, t) : ""}
      </div>

      {expanded ? (
        <div className="pointer-events-auto flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
          {visible.map((notification) => (
            <NotificationPill
              key={notification.id}
              notification={notification}
              reduceMotion={reduceMotion}
            />
          ))}
          <button
            type="button"
            onClick={toggleExpanded}
            aria-expanded={true}
            className="notif-solid border-border text-text-muted hover:text-text cursor-pointer self-center rounded-pill border px-3 py-1 text-xs font-semibold transition-colors"
          >
            {t("common:notifications.showLess")}
          </button>
        </div>
      ) : (
        <div className="relative">
          {front && (
            <div className="pointer-events-auto">
              <NotificationPill
                key={front.id}
                notification={front}
                reduceMotion={reduceMotion}
              />
            </div>
          )}
          {behind.map((notification, index) => (
            <button
              key={notification.id}
              type="button"
              onClick={toggleExpanded}
              aria-expanded={false}
              aria-label={t("common:notifications.showAll", { count: notifications.length })}
              className="notif-solid border-border rounded-card pointer-events-auto absolute inset-x-2 top-0 h-full cursor-pointer border"
              style={{
                transform: `translateY(${(index + 1) * 6}px) scale(${1 - (index + 1) * 0.04})`,
                zIndex: -(index + 1),
              }}
            />
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}
