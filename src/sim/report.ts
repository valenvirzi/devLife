import { CAREER_GOALS, getSeniorityRank } from "../gameEngine/careerLifecycle";
import type { CareerGoalId } from "../gameEngine/interfaces/CareerGoal";
import type { CareerGrade } from "../gameEngine/interfaces/CareerScorecard";
import {
  DEFAULT_FOCUSED_SESSION_CHANCE,
  DEFAULT_GRADE_DISTRIBUTION,
  DEFAULT_SAMPLE_INTERVAL_WEEKS,
  GOAL_LABELS,
  SIM_GRADES,
  type SimGrade,
} from "./constants";
import { deriveRunSeed } from "./rng";
import { runCareer } from "./runner";
import { SIM_STRATEGY_IDS } from "./types";
import type {
  CurvePoint,
  Percentiles,
  RunRecord,
  SimGroupSummary,
  SimOptions,
  SimReport,
  SimStrategyId,
} from "./types";

/** Rounds to 4 decimals so a rerun with the same seed serializes identically. */
function round(value: number, digits = 4): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function percentile(
  values: readonly number[],
  ratio: number,
): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * ratio;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  const weight = position - lower;
  return round(sorted[lower] + (sorted[upper] - sorted[lower]) * weight, 2);
}

export function buildPercentiles(values: readonly number[]): Percentiles {
  return {
    p10: percentile(values, 0.1),
    p50: percentile(values, 0.5),
    p90: percentile(values, 0.9),
    count: values.length,
  };
}

function median(values: readonly number[]): number {
  return percentile(values, 0.5) ?? 0;
}

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function share(count: number, total: number): number {
  return total === 0 ? 0 : count / total;
}

const ACHIEVEMENT_MILESTONES: readonly {
  id: string;
  test: (run: RunRecord) => boolean;
}[] = [
  { id: "first_job", test: (run) => run.firstJobWeek !== null },
  { id: "first_promotion", test: (run) => run.promotions > 0 },
  { id: "first_conversion", test: (run) => run.conversions > 0 },
  {
    id: "reach_senior",
    test: (run) => getSeniorityRank(run.peakSeniority) >= getSeniorityRank("Senior"),
  },
  { id: "five_tasks", test: (run) => run.tasksCompleted >= 5 },
  { id: "ten_courses", test: (run) => run.coursesCompleted >= 10 },
  { id: "level_10", test: (run) => run.levelsGained >= 10 },
  { id: "net_worth_10k", test: (run) => run.netWorth >= 10000 },
  { id: "goal_achieved", test: (run) => run.outcome === "goal_achieved" },
];

function buildCurves(runs: readonly RunRecord[]): CurvePoint[] {
  const byWeek = new Map<
    number,
    {
      level: number[];
      cash: number[];
      focus: number[];
      programmingSkills: number[];
    }
  >();

  for (const run of runs) {
    for (const sample of run.samples) {
      let bucket = byWeek.get(sample.week);
      if (!bucket) {
        bucket = { level: [], cash: [], focus: [], programmingSkills: [] };
        byWeek.set(sample.week, bucket);
      }
      bucket.level.push(sample.level);
      bucket.cash.push(sample.cash);
      bucket.focus.push(sample.focus);
      bucket.programmingSkills.push(sample.programmingSkills);
    }
  }

  return [...byWeek.entries()]
    .sort(([weekA], [weekB]) => weekA - weekB)
    .map(([week, bucket]) => ({
      week,
      runs: bucket.level.length,
      medianLevel: round(median(bucket.level), 2),
      medianCash: round(median(bucket.cash), 2),
      medianFocus: round(median(bucket.focus), 2),
      medianProgrammingSkills: round(median(bucket.programmingSkills), 2),
    }));
}

export function summarizeRuns(
  strategy: SimStrategyId,
  goal: CareerGoalId,
  runs: readonly RunRecord[],
): SimGroupSummary {
  const total = runs.length;
  const wins = runs.filter((run) => run.outcome === "goal_achieved");
  const failures = runs.filter(
    (run) => run.outcome === "burnout" || run.outcome === "bankruptcy",
  );
  const horizons = runs.filter((run) => run.outcome === "career_horizon");

  const careerGrades = Object.fromEntries(
    (["S", "A", "B", "C", "D"] as CareerGrade[]).map((grade) => [
      grade,
      runs.filter((run) => run.careerGrade === grade).length,
    ]),
  ) as Record<CareerGrade, number>;

  const gradeCounts = Object.fromEntries(
    SIM_GRADES.map((grade) => [
      grade,
      runs.reduce((sum, run) => sum + (run.gradeCounts[grade] ?? 0), 0),
    ]),
  ) as Record<(typeof SIM_GRADES)[number], number>;

  const perkPickRates: Record<string, number> = {};
  for (const run of runs) {
    for (const perkId of new Set(run.perkPicks)) {
      perkPickRates[perkId] = (perkPickRates[perkId] ?? 0) + 1;
    }
  }
  for (const perkId of Object.keys(perkPickRates)) {
    perkPickRates[perkId] = round(share(perkPickRates[perkId], total));
  }

  const offersBySeniority: Record<string, number> = {};
  for (const run of runs) {
    for (const [seniority, count] of Object.entries(run.offersBySeniority)) {
      offersBySeniority[seniority] = (offersBySeniority[seniority] ?? 0) + count;
    }
  }

  const totalWeeks = runs.reduce((sum, run) => sum + run.weeksPlayed, 0);
  const totalEvents = runs.reduce((sum, run) => sum + run.eventIds.length, 0);
  const uniqueEvents = runs.map((run) => new Set(run.eventIds).size);
  const runsWithJob = runs.filter((run) => run.firstJobWeek !== null);
  const runsWithPaidFirstJob = runs.filter(
    (run) => run.firstJobSalary !== null && run.firstJobSalary > 0,
  );
  const firstJobSalaries = runs
    .map((run) => run.firstJobSalary)
    .filter((salary): salary is number => salary !== null);

  const tasksCompleted = runs.reduce((sum, run) => sum + run.tasksCompleted, 0);
  const jobSessions = runs.reduce((sum, run) => sum + run.jobTaskSessions, 0);
  const projectsCompleted = runs.reduce(
    (sum, run) => sum + run.coursesCompleted,
    0,
  );
  const projectSessions = runs.reduce(
    (sum, run) => sum + run.finalProjectSessions,
    0,
  );

  return {
    strategy,
    goal,
    runs: total,
    wins: wins.length,
    failures: failures.length,
    horizons: horizons.length,
    winRate: round(share(wins.length, total)),
    failureRate: round(share(failures.length, total)),
    failCauses: {
      burnout: runs.filter((run) => run.outcome === "burnout").length,
      bankruptcy: runs.filter((run) => run.outcome === "bankruptcy").length,
    },
    weeksToWin: buildPercentiles(wins.map((run) => run.weeksPlayed)),
    weeksPlayed: buildPercentiles(runs.map((run) => run.weeksPlayed)),
    firstJobWeek: {
      median: percentile(
        runsWithJob.map((run) => run.firstJobWeek as number),
        0.5,
      ),
      byWeek6Share: round(
        share(
          runs.filter(
            (run) => run.firstJobWeek !== null && run.firstJobWeek <= 6,
          ).length,
          total,
        ),
      ),
      runsWithJob: runsWithJob.length,
    },
    firstLevelWeek: buildPercentiles(
      runs
        .map((run) => run.firstLevelWeek)
        .filter((week): week is number => week !== null),
    ),
    levelsPerRun: buildPercentiles(runs.map((run) => run.levelsGained)),
    careerGrades,
    tasks: {
      completedMean: round(mean(runs.map((run) => run.tasksCompleted))),
      sessionsPerTaskMean:
        tasksCompleted === 0 ? null : round(jobSessions / tasksCompleted),
    },
    projects: {
      completedMean: round(mean(runs.map((run) => run.coursesCompleted))),
      sessionsPerProjectMean:
        projectsCompleted === 0
          ? null
          : round(projectSessions / projectsCompleted),
    },
    gradeDistribution: {
      rounds: SIM_GRADES.reduce((sum, grade) => sum + gradeCounts[grade], 0),
      counts: gradeCounts,
    },
    perkPickRates,
    events: {
      perRunMean: round(mean(runs.map((run) => run.eventIds.length))),
      per100Weeks:
        totalWeeks === 0 ? 0 : round((totalEvents / totalWeeks) * 100),
      uniqueMean: round(mean(uniqueEvents)),
      repeatShare:
        totalEvents === 0
          ? 0
          : round(1 - mean(uniqueEvents) / (totalEvents / total)),
    },
    curves: buildCurves(runs),
    finalSkills: {
      programmingSkills: round(
        median(runs.map((run) => run.finalSkills.programmingSkills)),
      ),
      softSkills: round(median(runs.map((run) => run.finalSkills.softSkills))),
      learningSkills: round(
        median(runs.map((run) => run.finalSkills.learningSkills)),
      ),
      frontEnd: round(median(runs.map((run) => run.finalSkills.frontEnd))),
      backEnd: round(median(runs.map((run) => run.finalSkills.backEnd))),
      teamLead: round(median(runs.map((run) => run.finalSkills.teamLead))),
      languageAverage: round(
        median(runs.map((run) => run.finalSkills.languageAverage)),
      ),
      frameworkAverage: round(
        median(runs.map((run) => run.finalSkills.frameworkAverage)),
      ),
    },
    employment: {
      firstJobPaidZeroShare:
        runsWithPaidFirstJob.length === 0 && runsWithJob.length === 0
          ? null
          : round(
              share(
                runsWithJob.length - runsWithPaidFirstJob.length,
                runsWithJob.length,
              ),
            ),
      firstJobMedianSalary:
        firstJobSalaries.length === 0 ? null : round(median(firstJobSalaries)),
      jobsHeldMean: round(mean(runs.map((run) => run.jobsHeld))),
      applicationsMean: round(mean(runs.map((run) => run.applications))),
      promotionsMean: round(mean(runs.map((run) => run.promotions))),
      conversionsMean: round(mean(runs.map((run) => run.conversions))),
      offersBySeniority,
    },
    focus: {
      medianMinFocus: round(median(runs.map((run) => run.minFocus))),
      zeroFocusWeekShare:
        totalWeeks === 0
          ? 0
          : round(
              share(
                runs.reduce((sum, run) => sum + run.zeroFocusWeeks, 0),
                totalWeeks,
              ),
            ),
      maxJobStressMedian: round(median(runs.map((run) => run.maxJobStress))),
    },
    achievementRates: Object.fromEntries(
      ACHIEVEMENT_MILESTONES.map((milestone) => [
        milestone.id,
        round(share(runs.filter((run) => milestone.test(run)).length, total)),
      ]),
    ),
  };
}

/** Normalizes grade weights to sum to 1; a zero total is a caller bug. */
function resolveGradeDistribution(
  input?: Record<SimGrade, number>,
): Record<SimGrade, number> {
  const source = input ?? DEFAULT_GRADE_DISTRIBUTION;
  const total = SIM_GRADES.reduce(
    (sum, grade) => sum + Math.max(0, source[grade]),
    0,
  );
  if (total <= 0) {
    throw new Error("Grade distribution needs at least one positive weight.");
  }
  return Object.fromEntries(
    SIM_GRADES.map((grade) => [
      grade,
      round(Math.max(0, source[grade]) / total),
    ]),
  ) as Record<SimGrade, number>;
}

function resolveGoals(selection: SimOptions["goal"]): CareerGoalId[] {  if (selection !== "all") return [selection];
  return CAREER_GOALS.map((goal) => goal.id);
}

function resolveStrategies(
  selection: SimOptions["strategy"],
): SimStrategyId[] {
  if (selection !== "all") return [selection];
  return [...SIM_STRATEGY_IDS];
}

/**
 * Plays `options.runs` runs across the selected strategy × goal groups and
 * aggregates them. Runs per group are equal so no goal is under-sampled; the
 * report records the real total in `meta.totalRuns`.
 */
export function runSimulation(options: SimOptions): SimReport {
  const goals = resolveGoals(options.goal);
  const strategies = resolveStrategies(options.strategy);
  const groupCount = goals.length * strategies.length;
  const runsPerGroup = Math.max(1, Math.floor(options.runs / groupCount));

  const focusedSessionChance =
    options.focusedSessionChance ?? DEFAULT_FOCUSED_SESSION_CHANCE;
  const gradeDistribution = resolveGradeDistribution(options.gradeDistribution);
  const sampleIntervalWeeks =
    options.sampleIntervalWeeks ?? DEFAULT_SAMPLE_INTERVAL_WEEKS;

  const allRuns: RunRecord[] = [];
  const groups: SimGroupSummary[] = [];
  let globalRunIndex = 0;

  for (const strategy of strategies) {
    for (const goal of goals) {
      const runs: RunRecord[] = [];
      for (let index = 0; index < runsPerGroup; index += 1) {
        const seed = deriveRunSeed(options.seed, globalRunIndex);
        globalRunIndex += 1;
        runs.push(
          runCareer({
            goal,
            strategy,
            seed,
            focusedSessionChance,
            gradeDistribution,
            sampleIntervalWeeks,
            backgroundId: options.backgroundId,
            activeModifiers: options.activeModifiers,
          }),
        );
      }
      groups.push(summarizeRuns(strategy, goal, runs));
      allRuns.push(...runs);
    }
  }

  return {
    meta: {
      totalRuns: allRuns.length,
      runsPerGroup,
      seed: options.seed,
      strategies,
      goals,
      focusedSessionChance,
      gradeDistribution,
      sampleIntervalWeeks,
    },
    groups,
    runs: allRuns,
  };
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatNumber(value: number | null): string {
  if (value === null) return "–";
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatPercentiles(percentiles: Percentiles, digits = 2): string {
  if (percentiles.count === 0) return "–";
  const fmt = (value: number | null) =>
    value === null ? "–" : value.toFixed(digits);
  return `${fmt(percentiles.p10)} / ${fmt(percentiles.p50)} / ${fmt(
    percentiles.p90,
  )}`;
}

/** Markdown report: the human-facing half of the simulator output. */
export function renderReportMarkdown(report: SimReport): string {
  const lines: string[] = [];
  const { meta } = report;

  lines.push("# DevLife balance simulator report");
  lines.push("");
  lines.push(
    `Seed \`${meta.seed}\` · ${meta.totalRuns} runs (${meta.runsPerGroup} per strategy × goal group) · strategies: ${meta.strategies.join(", ")} · goals: ${meta.goals.join(", ")}`,
  );
  lines.push("");
  const gradeWeights = SIM_GRADES.map(
    (grade) =>
      `${grade} ${(meta.gradeDistribution[grade] * 100).toFixed(0)}%`,
  ).join(" / ");
  lines.push(
    `Focused Sessions: ${(meta.focusedSessionChance * 100).toFixed(0)}% of Work Sessions (grades ${gradeWeights}) · curve sample every ${meta.sampleIntervalWeeks} Weeks`,
  );
  lines.push("");

  lines.push("## Win / fail rate");
  lines.push("");
  lines.push(
    "| Strategy | Goal | Runs | Win % | Fail % | Horizon % | Weeks to win p10 / p50 / p90 |",
  );
  lines.push("| --- | --- | ---: | ---: | ---: | ---: | --- |");
  for (const group of report.groups) {
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${group.runs} | ${formatPercent(
        group.winRate,
      )} | ${formatPercent(group.failureRate)} | ${formatPercent(
        share(group.horizons, group.runs),
      )} | ${formatPercentiles(group.weeksToWin)} |`,
    );
  }
  lines.push("");

  lines.push("## Fail causes");
  lines.push("");
  lines.push(
    "| Strategy | Goal | Burnout | Bankruptcy | Horizon | Median weeks played |",
  );
  lines.push("| --- | --- | ---: | ---: | ---: | ---: |");
  for (const group of report.groups) {
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${group.failCauses.burnout} | ${group.failCauses.bankruptcy} | ${group.horizons} | ${formatNumber(group.weeksPlayed.p50)} |`,
    );
  }
  lines.push("");

  lines.push("## Progression");
  lines.push("");
  lines.push(
    "| Strategy | Goal | First job week (median) | First level week p50 | Levels per run p10 / p50 / p90 | Tasks completed | Sessions / task |",
  );
  lines.push("| --- | --- | ---: | ---: | --- | ---: | ---: |");
  for (const group of report.groups) {
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${formatNumber(
        group.firstJobWeek.median,
      )} | ${formatNumber(group.firstLevelWeek.p50)} | ${formatPercentiles(
        group.levelsPerRun,
      )} | ${group.tasks.completedMean} | ${formatNumber(
        group.tasks.sessionsPerTaskMean,
      )} |`,
    );
  }
  lines.push("");
  lines.push(
    "| Strategy | Goal | Courses per run | Sessions / project | Career grades S / A / B / C / D |",
  );
  lines.push("| --- | --- | ---: | ---: | --- |");
  for (const group of report.groups) {
    const grades = group.careerGrades;
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${group.projects.completedMean} | ${formatNumber(
        group.projects.sessionsPerProjectMean,
      )} | ${grades.S} / ${grades.A} / ${grades.B} / ${grades.C} / ${grades.D} |`,
    );
  }
  lines.push("");

  lines.push("## Employment and economy");
  lines.push("");
  lines.push(
    "| Strategy | Goal | First job $0 share | First job median salary | Jobs held | Applications | Promotions | Conversions |",
  );
  lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const group of report.groups) {
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${
        group.employment.firstJobPaidZeroShare === null
          ? "–"
          : formatPercent(group.employment.firstJobPaidZeroShare)
      } | ${formatNumber(
        group.employment.firstJobMedianSalary,
      )} | ${group.employment.jobsHeldMean} | ${
        group.employment.applicationsMean
      } | ${group.employment.promotionsMean} | ${
        group.employment.conversionsMean
      } |`,
    );
  }
  lines.push("");
  lines.push("### Job offers generated, by seniority");
  lines.push("");
  lines.push("| Strategy | Goal | Offers |");
  lines.push("| --- | --- | --- |");
  for (const group of report.groups) {
    const breakdown = Object.entries(group.employment.offersBySeniority)
      .sort(([a], [b]) => getSeniorityRank(a) - getSeniorityRank(b))
      .map(([seniority, count]) => `${seniority}: ${count}`)
      .join(", ");
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${
        breakdown || "–"
      } |`,
    );
  }
  lines.push("");

  lines.push("## Focus pressure");
  lines.push("");
  lines.push(
    "| Strategy | Goal | Median lowest Focus | Weeks at 0 Focus | Median max job stress |",
  );
  lines.push("| --- | --- | ---: | ---: | ---: |");
  for (const group of report.groups) {
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${formatNumber(
        group.focus.medianMinFocus,
      )} | ${formatPercent(group.focus.zeroFocusWeekShare)} | ${formatNumber(
        group.focus.maxJobStressMedian,
      )} |`,
    );
  }
  lines.push("");

  lines.push("## Focused Session grades");
  lines.push("");
  lines.push(
    `Grade distribution sampled per Work Session at ${(
      meta.focusedSessionChance * 100
    ).toFixed(0)}% chance. Rounds counted: ${report.groups.reduce(
      (sum, group) => sum + group.gradeDistribution.rounds,
      0,
    )}.`,
  );
  lines.push("");
  lines.push("| Strategy | Goal | S | A | B | C | F |");
  lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: |");
  for (const group of report.groups) {
    const counts = group.gradeDistribution.counts;
    const totalRounds = SIM_GRADES.reduce(
      (sum, grade) => sum + counts[grade],
      0,
    );
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${formatPercent(
        share(counts.S, totalRounds),
      )} | ${formatPercent(share(counts.A, totalRounds))} | ${formatPercent(
        share(counts.B, totalRounds),
      )} | ${formatPercent(share(counts.C, totalRounds))} | ${formatPercent(
        share(counts.F, totalRounds),
      )} |`,
    );
  }
  lines.push("");

  lines.push("## Perk pick rates");
  lines.push("");
  lines.push(
    "Share of runs in which each Perk was picked at least once (competent, grinder and scholar bots share one weight table).",
  );
  lines.push("");
  lines.push("| Strategy | Goal | Top picks |");
  lines.push("| --- | --- | --- |");
  for (const group of report.groups) {
    const picks = Object.entries(group.perkPickRates)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([perkId, rate]) => `${perkId} ${formatPercent(rate)}`)
      .join(", ");
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${picks || "–"} |`,
    );
  }
  lines.push("");

  lines.push("## Random Events");
  lines.push("");
  lines.push(
    "| Strategy | Goal | Events per run | Events per 100 Weeks | Unique events per run | Repeat share |",
  );
  lines.push("| --- | --- | ---: | ---: | ---: | ---: |");
  for (const group of report.groups) {
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${
        group.events.perRunMean
      } | ${group.events.per100Weeks} | ${group.events.uniqueMean} | ${formatPercent(
        group.events.repeatShare,
      )} |`,
    );
  }
  lines.push("");

  lines.push("## Achievement-shaped milestones");
  lines.push("");
  lines.push(
    "Provisional milestones derived from run stats until Achievements ship.",
  );
  lines.push("");
  lines.push("| Strategy | Goal | Milestones (share of runs) |");
  lines.push("| --- | --- | --- |");
  for (const group of report.groups) {
    const milestones = Object.entries(group.achievementRates)
      .map(([id, rate]) => `${id} ${formatPercent(rate)}`)
      .join(", ");
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${milestones} |`,
    );
  }
  lines.push("");

  lines.push("## Curves (medians across runs, sampled)");
  lines.push("");
  for (const group of report.groups) {
    lines.push(`### ${group.strategy} · ${GOAL_LABELS[group.goal]}`);
    lines.push("");
    lines.push(
      "| Week | Runs | Level | Cash | Focus | Programming |",
    );
    lines.push("| ---: | ---: | ---: | ---: | ---: | ---: |");
    for (const point of group.curves) {
      lines.push(
        `| ${point.week} | ${point.runs} | ${point.medianLevel} | ${point.medianCash} | ${point.medianFocus} | ${point.medianProgrammingSkills} |`,
      );
    }
    lines.push("");
  }

  lines.push("## Final skills (median at run end)");
  lines.push("");
  lines.push(
    "| Strategy | Goal | Programming | Soft | Learning | Front-end | Back-end | Team lead | Language avg | Framework avg |",
  );
  lines.push(
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  );
  for (const group of report.groups) {
    const skills = group.finalSkills;
    lines.push(
      `| ${group.strategy} | ${GOAL_LABELS[group.goal]} | ${skills.programmingSkills} | ${skills.softSkills} | ${skills.learningSkills} | ${skills.frontEnd} | ${skills.backEnd} | ${skills.teamLead} | ${skills.languageAverage} | ${skills.frameworkAverage} |`,
    );
  }
  lines.push("");
  lines.push("<!-- generated by npm run sim; do not edit by hand -->");
  lines.push("");
  return lines.join("\n");
}

export function reportFileBaseName(report: SimReport): string {
  const { meta } = report;
  return [
    "sim-report",
    meta.strategies.join("+"),
    meta.goals.join("+"),
    `seed${meta.seed}`,
  ].join("-");
}

/**
 * JSON payload with the meta, the group summaries and every run record, so a
 * report can be diffed or re-aggregated without replaying the runs.
 */
export function renderReportJson(report: SimReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}
