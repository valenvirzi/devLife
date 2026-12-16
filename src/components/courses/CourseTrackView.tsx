import { useEffect, useMemo, useState } from "react";
import {
  ArrowBigUpDash,
  Check,
  Clock,
  Lock,
  Play,
  Sparkles,
  Zap,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  COURSES,
  FRAMEWORKS,
  FREE_COURSES,
  LANGUAGES,
  SPECIALIZATIONS,
} from "../../gameEngine/coursesGeneration";
import {
  recommendCourses,
  type CourseRecommendation,
  type CourseSkillCategory,
} from "../../gameEngine/courseRecommendations";
import type { Course } from "../../gameEngine/interfaces/Course";
import { isCourseAvailable } from "../../gameEngine/isCourseAvailable";
import { isCourseCompleted } from "../../gameEngine/isCourseCompleted";
import { getEffectiveCourseCost } from "../../gameEngine/perks";
import { getFreeCourseTier } from "../../gameEngine/runSetup";
import { useGameStore } from "../../store/useGameStore";
import { ConfirmModal } from "../modals";
import { Pressable } from "../motion/Pressable";
import { useReducedMotion } from "../motion/useReducedMotion";
import DifficultyIndicator from "./DifficultyIndicator";

type FamilyFilter = "all" | CourseSkillCategory;
type NodeVariant = "free" | "paid";
type TierNodeState = "done" | "inProgress" | "available" | "locked";

interface FamilyConfig {
  id: CourseSkillCategory;
  labelKey: string;
  techs: string[];
  paidByTech: Record<string, Course[]>;
  freeByTech: Record<string, Course[]>;
}

const FAMILIES: FamilyConfig[] = [
  {
    id: "specializations",
    labelKey: "courses:courses.specializations",
    techs: SPECIALIZATIONS,
    paidByTech: COURSES.specializationsCourses,
    freeByTech: FREE_COURSES.specializationsCourses,
  },
  {
    id: "languages",
    labelKey: "courses:courses.languages",
    techs: LANGUAGES,
    paidByTech: COURSES.languagesCourses,
    freeByTech: FREE_COURSES.languagesCourses,
  },
  {
    id: "frameworks",
    labelKey: "courses:courses.frameworks",
    techs: FRAMEWORKS,
    paidByTech: COURSES.frameworksCourses,
    freeByTech: FREE_COURSES.frameworksCourses,
  },
];

interface SelectedNode {
  tech: string;
  tierIndex: number;
}

interface CourseTrackViewProps {
  initialFamily?: FamilyFilter;
  initialTech?: string;
}

const CourseTrackView = ({
  initialFamily,
  initialTech,
}: CourseTrackViewProps = {}) => {
  const { t } = useTranslation(["common", "courses"]);
  const reducedMotion = useReducedMotion();
  const {
    player,
    currentJob,
    careerGoalId,
    currentCourse,
    enrollInCourse,
    backgroundId,
  } = useGameStore();
  const freeCourseTier = getFreeCourseTier(backgroundId);

  const [familyFilter, setFamilyFilter] = useState<FamilyFilter>(
    initialFamily ?? "all",
  );
  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(
    initialTech ? { tech: initialTech, tierIndex: 0 } : null,
  );
  const [variantByNodeKey, setVariantByNodeKey] = useState<
    Record<string, NodeVariant>
  >({});
  const [pendingReplaceCourse, setPendingReplaceCourse] =
    useState<Course | null>(null);

  useEffect(() => {
    if (initialFamily) {
      setFamilyFilter(initialFamily);
    }
    if (initialTech) {
      const targetFamily = FAMILIES.find((f) => f.techs.includes(initialTech));
      let bestTier = 0;
      if (targetFamily) {
        const freeCourses = targetFamily.freeByTech[initialTech] ?? [];
        const paidCourses = targetFamily.paidByTech[initialTech] ?? [];
        const availIdx = freeCourses.findIndex((freeCourse, idx) => {
          const paidCourse = paidCourses[idx];
          const freeAvail =
            !isCourseCompleted(player, freeCourse) &&
            isCourseAvailable(player, freeCourse, freeCourseTier);
          const paidAvail =
            paidCourse != null &&
            !isCourseCompleted(player, paidCourse) &&
            isCourseAvailable(player, paidCourse, freeCourseTier);
          return freeAvail || paidAvail;
        });
        if (availIdx >= 0) bestTier = availIdx;
      }
      setSelectedNode({ tech: initialTech, tierIndex: bestTier });
      const el = document.getElementById(`course-track-${initialTech}`);
      if (el) {
        el.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "center",
        });
      }
    }
    // Only re-run when deep-link params change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFamily, initialTech]);

  const recommendations = useMemo(
    () =>
      recommendCourses(
        { player, currentJob, careerGoalId, currentCourse },
        3,
      ),
    [player, currentJob, careerGoalId, currentCourse],
  );

  const recByTech = useMemo(() => {
    const map = new Map<string, CourseRecommendation>();
    for (const rec of recommendations) {
      map.set(rec.tech, rec);
    }
    return map;
  }, [recommendations]);

  const getNodeKey = (tech: string, tierIndex: number) =>
    `${tech}:${tierIndex}`;

  const getDefaultVariant = (
    tech: string,
    tierIndex: number,
    freeCourse: Course,
    paidCourse: Course,
  ): NodeVariant => {
    const key = getNodeKey(tech, tierIndex);
    if (variantByNodeKey[key]) return variantByNodeKey[key];
    if (currentCourse?.id === paidCourse.id) return "paid";
    if (currentCourse?.id === freeCourse.id) return "free";
    const rec = recByTech.get(tech);
    if (rec && rec.tier === tierIndex + 1) {
      return rec.course.cost > 0 ? "paid" : "free";
    }
    const freeDone = isCourseCompleted(player, freeCourse);
    const paidDone = isCourseCompleted(player, paidCourse);
    if (freeDone && !paidDone) return "paid";
    if (paidDone && !freeDone) return "free";
    const paidCost = getEffectiveCourseCost(player, paidCourse.cost);
    return player.money >= paidCost ? "paid" : "free";
  };

  const getTierNodeState = (
    freeCourse: Course,
    paidCourse: Course,
  ): TierNodeState => {
    const isEnrolled =
      currentCourse?.id === freeCourse.id ||
      currentCourse?.id === paidCourse.id;
    if (isEnrolled) return "inProgress";

    const freeDone = isCourseCompleted(player, freeCourse);
    const paidDone = isCourseCompleted(player, paidCourse);
    if (freeDone && paidDone) return "done";

    const freeAvail = isCourseAvailable(player, freeCourse, freeCourseTier);
    const paidAvail = isCourseAvailable(player, paidCourse, freeCourseTier);
    if (freeAvail || paidAvail) return "available";

    if (freeDone || paidDone) return "done";
    return "locked";
  };

  const handleSelectNode = (tech: string, tierIndex: number) => {
    setSelectedNode((prev) =>
      prev && prev.tech === tech && prev.tierIndex === tierIndex
        ? null
        : { tech, tierIndex },
    );
  };

  const handleVariantChange = (
    tech: string,
    tierIndex: number,
    variant: NodeVariant,
  ) => {
    setVariantByNodeKey((prev) => ({
      ...prev,
      [getNodeKey(tech, tierIndex)]: variant,
    }));
  };

  const handleEnrollClick = (course: Course) => {
    if (currentCourse && currentCourse.id !== course.id) {
      setPendingReplaceCourse(course);
      return;
    }
    enrollInCourse(course);
  };

  const handleConfirmReplace = () => {
    if (pendingReplaceCourse) {
      enrollInCourse(pendingReplaceCourse);
    }
    setPendingReplaceCourse(null);
  };

  const handleSelectRecommendation = (rec: CourseRecommendation) => {
    if (familyFilter !== "all" && familyFilter !== rec.category) {
      setFamilyFilter("all");
    }
    setSelectedNode({ tech: rec.tech, tierIndex: Math.max(0, rec.tier - 1) });
    requestAnimationFrame(() => {
      const el = document.getElementById(`course-track-${rec.tech}`);
      if (el) {
        el.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "center",
        });
      }
    });
  };

  const visibleFamilies =
    familyFilter === "all"
      ? FAMILIES
      : FAMILIES.filter((f) => f.id === familyFilter);

  return (
    <section className="flex flex-col gap-4">
      {/* Recommended for you quick-jump strip */}
      {recommendations.length > 0 && (
        <div
          aria-label={t("courses:courses.recommendedForYou", "Recommended for you")}
          className="ui-card border-accent/40 flex flex-col gap-2 p-3"
        >
          <div className="text-accent flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {t("courses:courses.recommendedForYou", "Recommended for you")}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {recommendations.slice(0, 3).map((rec) => {
              const isSelected =
                selectedNode?.tech === rec.tech &&
                selectedNode?.tierIndex === rec.tier - 1;
              const reasonLabel =
                rec.reason === "promotion"
                  ? t("courses:courses.recommendedForPromotion")
                  : t("courses:courses.recommendedForGoal");

              return (
                <button
                  key={rec.courseId}
                  type="button"
                  onClick={() => handleSelectRecommendation(rec)}
                  className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                    isSelected
                      ? "border-accent bg-accent/20 text-text ring-accent/40 ring-1"
                      : "border-border bg-surface text-text hover:border-accent/60"
                  }`}
                >
                  <span className="font-semibold">
                    {t(`skills.${rec.tech}`)}{" "}
                    <span className="text-text-muted font-mono">
                      {t("courses:courses.tierShort", { tier: rec.tier })}
                    </span>
                  </span>
                  <span className="border-accent/40 bg-accent/15 text-accent rounded-full border px-2 py-0.5 text-[11px] font-semibold">
                    {reasonLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Family filter tabs */}
      <div
        role="tablist"
        aria-label={t("courses:courses.trackView")}
        className="flex flex-wrap gap-1.5"
      >
        {(
          [
            { id: "all", label: t("courses:courses.allFamilies") },
            { id: "specializations", label: t("courses:courses.specializations") },
            { id: "languages", label: t("courses:courses.languages") },
            { id: "frameworks", label: t("courses:courses.frameworks") },
          ] as const
        ).map((tab) => {
          const active = familyFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFamilyFilter(tab.id)}
              className={`min-h-11 cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-text-muted hover:text-text"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* State legend */}
      <div className="text-text-muted flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          {t("courses:courses.locked")}
        </span>
        <span className="inline-flex items-center gap-1">
          <span
            className="border-border bg-surface inline-block h-2.5 w-2.5 rounded-full border"
            aria-hidden="true"
          />
          {t("courses:courses.available")}
        </span>
        <span className="text-primary inline-flex items-center gap-1 font-medium">
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          {t("courses:courses.inProgress")}
        </span>
        <span className="text-success inline-flex items-center gap-1 font-medium">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          {t("courses:courses.completed")}
        </span>
      </div>

      {/* Grouped family tracks */}
      <div className="flex flex-col gap-5">
        {visibleFamilies.map((family) => (
          <div key={family.id} className="flex flex-col gap-2.5">
            <h3 className="text-text-muted text-xs font-bold tracking-wider uppercase">
              {t(family.labelKey)}
            </h3>
            <div className="flex flex-col gap-2.5">
              {family.techs.map((tech) => {
                const freeCourses = family.freeByTech[tech] ?? [];
                const paidCourses = family.paidByTech[tech] ?? [];
                const currentSkill = player.skills[family.id][tech] ?? 0;
                const rec = recByTech.get(tech);
                const isRowSelected = selectedNode?.tech === tech;
                const selectedTierIndex = isRowSelected
                  ? selectedNode.tierIndex
                  : null;

                return (
                  <article
                    key={tech}
                    id={`course-track-${tech}`}
                    className={`ui-card flex flex-col gap-3 p-3.5 ${
                      initialTech === tech
                        ? "border-primary ring-primary/30 ring-2"
                        : rec
                          ? "border-accent/60"
                          : ""
                    }`}
                  >
                    {/* Track row header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-text font-semibold">
                          {t(`skills.${tech}`)}
                        </span>
                        <span className="bg-surface-muted text-text-muted rounded px-1.5 py-0.5 font-mono text-xs">
                          {currentSkill}
                        </span>
                      </div>
                      {rec && (
                        <span className="border-accent/40 bg-accent/15 text-accent inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {t("courses:courses.recommended")} ·{" "}
                          {rec.reason === "promotion"
                            ? t("courses:courses.recommendedForPromotion")
                            : t("courses:courses.recommendedForGoal")}
                        </span>
                      )}
                    </div>

                    {/* Tier nodes row */}
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                      {freeCourses.map((freeCourse, tierIndex) => {
                        const paidCourse = paidCourses[tierIndex];
                        if (!paidCourse) return null;

                        const nodeState = getTierNodeState(
                          freeCourse,
                          paidCourse,
                        );
                        const isSelected = selectedTierIndex === tierIndex;
                        const isRecommendedTier =
                          rec?.tier === tierIndex + 1;
                        const freeDone = isCourseCompleted(player, freeCourse);
                        const paidDone = isCourseCompleted(player, paidCourse);

                        const stateClasses =
                          nodeState === "inProgress"
                            ? "border-primary bg-primary/15 text-primary"
                            : nodeState === "done"
                              ? "border-success/60 bg-success/10 text-success"
                              : nodeState === "available"
                                ? "border-border bg-surface text-text hover:border-primary/60"
                                : "border-border/60 bg-surface-muted/60 text-text-muted";

                        return (
                          <button
                            key={freeCourse.id}
                            type="button"
                            onClick={() => handleSelectNode(tech, tierIndex)}
                            aria-expanded={isSelected}
                            aria-label={`${t(`skills.${tech}`)} ${t("courses:courses.tierLabel", { tier: tierIndex + 1 })} (${t(`courses:courses.${nodeState === "done" ? "completed" : nodeState}`)})`}
                            className={`relative flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border px-2 py-1.5 text-xs font-semibold transition-all ${stateClasses} ${
                              isSelected ? "ring-primary ring-2 ring-offset-1" : ""
                            }`}
                          >
                            {isRecommendedTier && (
                              <span
                                className="bg-accent text-accent-foreground absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                                title={t("courses:courses.recommended")}
                              >
                                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                              </span>
                            )}
                            <div className="flex items-center gap-1">
                              {nodeState === "done" && (
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {nodeState === "inProgress" && (
                                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {nodeState === "locked" && (
                                <Lock className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>
                                {t("courses:courses.tierShort", {
                                  tier: tierIndex + 1,
                                })}
                              </span>
                            </div>
                            <span className="text-text-muted text-[10px] font-normal">
                              {freeDone && paidDone
                                ? "2/2"
                                : paidDone
                                  ? t("courses:courses.paidShort")
                                  : freeDone
                                    ? t("courses:courses.freeShort")
                                    : nodeState === "inProgress"
                                      ? t("courses:courses.activeShort")
                                      : ""}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Expanded tier node detail panel with Free/Paid toggle */}
                    {selectedTierIndex !== null &&
                      freeCourses[selectedTierIndex] &&
                      paidCourses[selectedTierIndex] && (() => {
                        const freeCourse = freeCourses[selectedTierIndex];
                        const paidCourse = paidCourses[selectedTierIndex];
                        const activeVariant = getDefaultVariant(
                          tech,
                          selectedTierIndex,
                          freeCourse,
                          paidCourse,
                        );
                        const activeCourse =
                          activeVariant === "paid" ? paidCourse : freeCourse;
                        const effectiveCost = getEffectiveCourseCost(
                          player,
                          activeCourse.cost,
                        );
                        const available = isCourseAvailable(
                          player,
                          activeCourse,
                          freeCourseTier,
                        );
                        const completed = isCourseCompleted(player, activeCourse);
                        const currentlyEnrolled =
                          currentCourse?.id === activeCourse.id;
                        const notEnoughMoney =
                          available &&
                          !completed &&
                          !currentlyEnrolled &&
                          effectiveCost > 0 &&
                          player.money < effectiveCost;
                        const isDisabled =
                          !available ||
                          currentlyEnrolled ||
                          completed ||
                          notEnoughMoney;

                        const skillImpactMap =
                          activeCourse.skillImpact[family.id];
                        const skillGain = skillImpactMap?.[tech] ?? 0;
                        const progGain =
                          activeCourse.cost > 0 && activeCourse.difficulty >= 3
                            ? 1
                            : 0;

                        const getActionLabel = () => {
                          if (completed) return t("courses:courses.completed");
                          if (currentlyEnrolled)
                            return t("courses:courses.inProgress");
                          if (!available)
                            return t("courses:courses.lockedReason");
                          if (notEnoughMoney) {
                            return t("courses:courses.shortBy", {
                              short: effectiveCost - player.money,
                            });
                          }
                          if (effectiveCost === 0)
                            return t("courses:courses.startCourse");
                          return `${t("courses:courses.buyFor")} $${effectiveCost}`;
                        };

                        return (
                          <div className="border-border bg-surface-muted/40 flex flex-col gap-3 rounded-lg border p-3">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex flex-col gap-1">
                                <h4 className="text-text text-sm font-semibold">
                                  {t(
                                    `courses:courses.${activeCourse.titlePrefix}`,
                                  )}{" "}
                                  {t(`skills.${activeCourse.tech}`)}
                                </h4>
                                <DifficultyIndicator
                                  difficulty={activeCourse.difficulty}
                                />
                              </div>

                              {/* Free / Paid toggle per node */}
                              <div
                                role="group"
                                aria-label={t("courses:courses.courseMode")}
                                className="border-border bg-surface inline-flex rounded-lg border p-0.5"
                              >
                                <button
                                  type="button"
                                  aria-pressed={activeVariant === "free"}
                                  onClick={() =>
                                    handleVariantChange(
                                      tech,
                                      selectedTierIndex,
                                      "free",
                                    )
                                  }
                                  className={`min-h-11 cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                                    activeVariant === "free"
                                      ? "bg-primary text-primary-foreground"
                                      : "text-text-muted hover:text-text"
                                  }`}
                                >
                                  {t("courses:courses.free")}
                                  {isCourseCompleted(player, freeCourse)
                                    ? " ✓"
                                    : ""}
                                </button>
                                <button
                                  type="button"
                                  aria-pressed={activeVariant === "paid"}
                                  onClick={() =>
                                    handleVariantChange(
                                      tech,
                                      selectedTierIndex,
                                      "paid",
                                    )
                                  }
                                  className={`min-h-11 cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                                    activeVariant === "paid"
                                      ? "bg-primary text-primary-foreground"
                                      : "text-text-muted hover:text-text"
                                  }`}
                                >
                                  {t("courses:courses.paid")} ($
                                  {getEffectiveCourseCost(
                                    player,
                                    paidCourse.cost,
                                  )}
                                  )
                                  {isCourseCompleted(player, paidCourse)
                                    ? " ✓"
                                    : ""}
                                </button>
                              </div>
                            </div>

                            {/* Stats & Reward chips */}
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="border-border bg-surface text-energy-stat inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium">
                                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                                {activeCourse.statImpact.energy}
                              </span>
                              <span className="border-border bg-surface text-warning inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                {activeCourse.duration}{" "}
                                {t("courses:courses.weeks")}
                              </span>
                              <span className="border-border bg-surface text-text inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold">
                                <ArrowBigUpDash
                                  className="text-xp h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                {t(`skills.${tech}`)} +{skillGain}
                              </span>
                              <span className="border-border bg-surface text-text inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold">
                                +{activeCourse.rewardExp} XP
                              </span>
                              <span className="border-border bg-surface text-text inline-flex items-center gap-1 rounded-md border px-2 py-1 font-medium">
                                {t("stats.learning")} +1
                              </span>
                              {progGain > 0 && (
                                <span className="border-border bg-surface text-primary inline-flex items-center gap-1 rounded-md border px-2 py-1 font-semibold">
                                  {t("stats.programmingSkills")} +{progGain}
                                </span>
                              )}
                            </div>

                            <Pressable
                              className={`ui-button-primary min-h-11 w-full p-2 text-sm font-semibold ${
                                isDisabled ? "" : "cursor-pointer"
                              }`}
                              disabled={isDisabled}
                              type="button"
                              onClick={() => handleEnrollClick(activeCourse)}
                            >
                              {getActionLabel()}
                            </Pressable>
                          </div>
                        );
                      })()}
                  </article>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <ConfirmModal
        isOpen={pendingReplaceCourse !== null}
        title={t("courses:courses.replaceCourseTitle")}
        message={t("courses:courses.replaceCourseConfirm")}
        variant="warning"
        onConfirm={handleConfirmReplace}
        onCancel={() => setPendingReplaceCourse(null)}
      />
    </section>
  );
};

export default CourseTrackView;
