import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CAREER_GOALS } from "../gameEngine/careerLifecycle";
import { BACKGROUNDS, CHALLENGE_MODIFIERS } from "../gameEngine/runSetup";
import {
  DEFAULT_GRADE_DISTRIBUTION,
  DEFAULT_SAMPLE_INTERVAL_WEEKS,
  DEFAULT_SIM_RUNS,
  DEFAULT_SIM_SEED,
  SIM_GRADES,
  SIM_REPORT_DIR,
  type SimGrade,
} from "./constants";
import {
  renderReportJson,
  renderReportMarkdown,
  reportFileBaseName,
  runSimulation,
} from "./report";
import {
  SIM_STRATEGY_IDS,
  type SimGoalSelection,
  type SimOptions,
  type SimStrategySelection,
} from "./types";

const STRATEGY_CHOICES = [...SIM_STRATEGY_IDS, "all"] as const;
const GOAL_CHOICES = [...CAREER_GOALS.map((goal) => goal.id), "all"] as const;

const HELP = `DevLife balance simulator (headless, engine-only)

Usage:
  npm run sim -- [options]

Options:
  --runs <n>              Total runs, split evenly across strategy x goal groups (default ${DEFAULT_SIM_RUNS})
  --strategy <id|all>     ${STRATEGY_CHOICES.join(" | ")} (default competent)
  --goal <id|all>         ${GOAL_CHOICES.join(" | ")} (default all)
  --seed <n>              Base seed; the same seed always produces the same report (default ${DEFAULT_SIM_SEED})
  --focused-sessions <p>  Chance in [0,1] that a Work Session is a Focused Session (default 0)
  --grades <S,A,B,C,F>   Grade weights for Focused Sessions, normalized (default ${SIM_GRADES.map(
    (grade) => `${grade}:${DEFAULT_GRADE_DISTRIBUTION[grade]}`,
  ).join(",")})
  --background <id>       Background every run starts with (default self-taught)
  --modifiers <ids>       Comma-separated Challenge Modifiers, e.g. recession,inflation
  --sample-every <weeks>  Weeks between curve samples (default ${DEFAULT_SAMPLE_INTERVAL_WEEKS})
  --out <dir>             Report directory (default ${SIM_REPORT_DIR}/)
  --help                  Show this help

Writes <out>/<base>.md and <out>/<base>.json.`;

interface CliOptions extends SimOptions {
  outDir: string;
  help: boolean;
}

class UsageError extends Error {}

function readValue(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new UsageError(`${flag} needs a value.`);
  }
  return value;
}

function parseInteger(raw: string, flag: string): number {
  if (!/^-?\d+$/.test(raw)) {
    throw new UsageError(`${flag} must be an integer, got "${raw}".`);
  }
  return Number.parseInt(raw, 10);
}

function parseNumber(raw: string, flag: string): number {
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new UsageError(`${flag} must be a number, got "${raw}".`);
  }
  return value;
}

function isOneOf<T extends string>(
  value: string,
  choices: readonly T[],
): value is T {
  return (choices as readonly string[]).includes(value);
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    runs: DEFAULT_SIM_RUNS,
    strategy: "competent",
    goal: "all",
    seed: DEFAULT_SIM_SEED,
    focusedSessionChance: 0,
    sampleIntervalWeeks: DEFAULT_SAMPLE_INTERVAL_WEEKS,
    outDir: SIM_REPORT_DIR,
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    switch (flag) {
      case "--help":
      case "-h": {
        options.help = true;
        break;
      }
      case "--runs": {
        options.runs = parseInteger(readValue(argv, index, flag), flag);
        index += 1;
        break;
      }
      case "--strategy": {
        const raw = readValue(argv, index, flag);
        if (!isOneOf(raw, STRATEGY_CHOICES)) {
          throw new UsageError(
            `Unknown strategy "${raw}". Use one of: ${STRATEGY_CHOICES.join(", ")}.`,
          );
        }
        options.strategy = raw as SimStrategySelection;
        index += 1;
        break;
      }
      case "--goal": {
        const raw = readValue(argv, index, flag);
        if (!isOneOf(raw, GOAL_CHOICES)) {
          throw new UsageError(
            `Unknown goal "${raw}". Use one of: ${GOAL_CHOICES.join(", ")}.`,
          );
        }
        options.goal = raw as SimGoalSelection;
        index += 1;
        break;
      }
      case "--seed": {
        options.seed = parseInteger(readValue(argv, index, flag), flag);
        index += 1;
        break;
      }
      case "--focused-sessions": {
        options.focusedSessionChance = parseNumber(
          readValue(argv, index, flag),
          flag,
        );
        index += 1;
        break;
      }
      case "--grades": {
        const raw = readValue(argv, index, flag);
        const parts = raw.split(",").map((part) => Number(part.trim()));
        if (
          parts.length !== SIM_GRADES.length ||
          parts.some((value) => !Number.isFinite(value) || value < 0)
        ) {
          throw new UsageError(
            `--grades needs ${SIM_GRADES.length} non-negative numbers: ${SIM_GRADES.join(",")}.`,
          );
        }
        if (parts.every((value) => value === 0)) {
          throw new UsageError(
            "--grades needs at least one positive weight.",
          );
        }
        options.gradeDistribution = Object.fromEntries(
          SIM_GRADES.map((grade, gradeIndex) => [grade, parts[gradeIndex]]),
        ) as Record<SimGrade, number>;
        index += 1;
        break;
      }
      case "--sample-every": {
        options.sampleIntervalWeeks = parseInteger(
          readValue(argv, index, flag),
          flag,
        );
        index += 1;
        break;
      }
      case "--background": {
        const raw = readValue(argv, index, flag);
        if (!BACKGROUNDS.some((background) => background.id === raw)) {
          throw new UsageError(
            `Unknown background "${raw}". Use one of: ${BACKGROUNDS.map((background) => background.id).join(", ")}.`,
          );
        }
        options.backgroundId = raw;
        index += 1;
        break;
      }
      case "--modifiers": {
        const ids = readValue(argv, index, flag)
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean);
        const unknown = ids.filter(
          (id) => !CHALLENGE_MODIFIERS.some((modifier) => modifier.id === id),
        );
        if (unknown.length > 0) {
          throw new UsageError(
            `Unknown modifier(s): ${unknown.join(", ")}.`,
          );
        }
        options.activeModifiers = ids;
        index += 1;
        break;
      }
      case "--out": {
        options.outDir = readValue(argv, index, flag);
        index += 1;
        break;
      }
      default: {
        throw new UsageError(`Unknown option "${flag}".`);
      }
    }
  }

  if (options.runs < 1) {
    throw new UsageError("--runs must be at least 1.");
  }
  if (
    options.focusedSessionChance === undefined ||
    options.focusedSessionChance < 0 ||
    options.focusedSessionChance > 1
  ) {
    throw new UsageError("--focused-sessions must be between 0 and 1.");
  }
  if (
    options.sampleIntervalWeeks === undefined ||
    options.sampleIntervalWeeks < 1
  ) {
    throw new UsageError("--sample-every must be at least 1 Week.");
  }

  return options;
}

function main(): void {
  const argv = process.argv.slice(2);
  let options: CliOptions;

  try {
    options = parseArgs(argv);
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(`Error: ${error.message}`);
      console.error("");
      console.error(HELP);
      process.exitCode = 1;
      return;
    }
    throw error;
  }

  if (options.help) {
    console.log(HELP);
    return;
  }

  const startedAt = Date.now();
  const report = runSimulation(options);
  const elapsedSeconds = (Date.now() - startedAt) / 1000;

  const outDir = resolve(options.outDir);
  mkdirSync(outDir, { recursive: true });
  const baseName = reportFileBaseName(report);
  const markdownPath = join(outDir, `${baseName}.md`);
  const jsonPath = join(outDir, `${baseName}.json`);
  writeFileSync(markdownPath, renderReportMarkdown(report), "utf8");
  writeFileSync(jsonPath, renderReportJson(report), "utf8");

  console.log(
    `Played ${report.meta.totalRuns} runs (${report.meta.runsPerGroup} per group) in ${elapsedSeconds.toFixed(1)}s.`,
  );
  for (const group of report.groups) {
    console.log(
      [
        `${group.strategy}/${group.goal}`,
        `win ${(group.winRate * 100).toFixed(1)}%`,
        `fail ${(group.failureRate * 100).toFixed(1)}%`,
        `median weeks ${group.weeksToWin.p50 ?? "-"}`,
        `first job ${group.firstJobWeek.median ?? "-"}`,
      ].join(" · "),
    );
  }
  console.log("");
  console.log(`Markdown: ${markdownPath}`);
  console.log(`JSON:     ${jsonPath}`);
}

main();
