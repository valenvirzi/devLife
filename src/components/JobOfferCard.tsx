import {
  Bookmark,
  Brain,
  Briefcase,
  Clock,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import RemoteTag from "./RemoteTag";
import type { Job } from "../gameEngine/interfaces/Job";
import { useGameStore } from "../store/useGameStore";
import { getSortedJobRequirements } from "../gameEngine/getSortedJobRequirements";
import { t } from "i18next";

const SkillTag = ({
  name,
  level,
  isMet,
}: {
  name: string;
  level: number;
  isMet: boolean;
}) => (
  <li
    className={`flex items-center justify-between rounded border px-2 py-1 text-xs ${isMet ? "border-emerald-500/20 bg-emerald-500/10" : "border-slate-700 bg-slate-800"}`}
  >
    <span
      className={`mr-2 capitalize ${isMet ? "text-emerald-400" : "text-slate-300"}`}
    >
      {name}
    </span>
    <span className="font-bold text-cyan-400">
      {t("common.lv")}.{level}
    </span>
  </li>
);

const JobOfferCard = ({ job }: { job: Job }) => {
  const { player, updateCurrentJob, generateNewJobTask } = useGameStore();

  const requirementsList = getSortedJobRequirements(player, job.requirements);

  const handleApply = () => {
    // TODO: Change this to a "Submit Application" flow where there's a chance of rejection based on player stats
    updateCurrentJob(job);
    generateNewJobTask();
  };

  const isContract = !!job.duration;

  return (
    <div className="relative w-full max-w-md overflow-hidden rounded-xl border-2 border-slate-700 bg-slate-900 font-sans text-slate-100 shadow-2xl">
      {/* 1. HEADER: Role & Company */}
      <div className="border-b border-slate-700 bg-gradient-to-r from-slate-800 to-slate-900 px-4 py-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-start justify-between text-lg">
            <div className="flex items-center gap-3">
              <span className="font-medium text-slate-400">
                {job.seniorityLevel}
              </span>
            </div>
            <div className="text-right">
              <div className="font-bold text-emerald-400">
                ${job.salary}
                <span className="text-xs text-slate-500">
                  /{t("common.week")}
                </span>
              </div>
            </div>
          </div>
          <h2 className="text-lg font-bold tracking-tight text-white">
            {job.title}
          </h2>
          <div className="flex items-center justify-between text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <Briefcase size={14} />
              <span>{job.company}</span>
            </div>
            {job.isRemote && <RemoteTag />}
          </div>
        </div>
      </div>

      {/* 2. STATS GRID: The Cost/Benefit Analysis */}
      <div className="grid grid-cols-2 divide-x divide-slate-700 border-b border-slate-700 bg-slate-800/50">
        {/* Costs (Impacts) */}
        <div className="flex flex-col gap-2 p-4">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            {t("jobs:jobs.weeklyCost")}
          </p>

          <div className="flex items-center gap-2 text-sm">
            <div className="flex items-center gap-2 text-rose-300">
              <Brain size={16} />
              <span>Mental</span>
            </div>
            <span
              className={`font-semibold ${job.statImpact.mental > 0 ? "text-rose-400" : "text-emerald-400"}`}
            >
              {job.statImpact.mental < 0 ? "+" : "-"}
              {job.statImpact.mental}
            </span>
          </div>
          <hr className="border-slate-700" />
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            {t("jobs:jobs.taskCost")}
          </p>
          <div className="flex items-center gap-2 text-sm">
            <div className="flex items-center gap-2 text-yellow-300">
              <Zap size={16} /> <span>{t("stats.energy")}</span>
            </div>
            <span
              className={`font-semibold ${job.statImpact.energy > 0 ? "text-rose-400" : "text-emerald-400"}`}
            >
              {job.statImpact.energy < 0 ? "+" : "-"}
              {job.statImpact.energy}
            </span>
          </div>
        </div>

        {/* Benefits (Learning/Growth) */}
        <div className="flex flex-col gap-2 p-4">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            {t("stats.xpBonus")}
          </p>

          {job.statImpact.learningSkills ? (
            <div className="flex items-center gap-2 text-sm">
              <div className="flex items-center gap-2 text-blue-400">
                <TrendingUp size={16} />
              </div>
              <span className="font-semibold text-blue-400">
                +{job.statImpact.learningSkills}%
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-600 italic">
              {t("stats.noBonus")}
            </div>
          )}
          {isContract && (
            <>
              <hr className="border-slate-700" />
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  {t("jobs:jobs.contract")}
                </p>
                <div className="flex items-center gap-2 text-sm text-amber-400">
                  <Clock size={16} />{" "}
                  <span>
                    {job.duration} {t("common.week")}s
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="space-y-4 p-4">
        {/* 3. REQUIREMENTS (The "Can I apply?" check) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-end justify-between">
            <h3 className="text-sm font-semibold text-slate-300 uppercase">
              {t("jobs:jobs.requirements")}
            </h3>
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <Users size={14} />
              <span>
                {job.otherApplicants} {t("jobs:jobs.applicants")}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-slate-700/50 bg-slate-800/50 p-2">
            {/* Years XP */}
            <div className="flex items-center justify-between border-b border-slate-700 pb-2 text-sm">
              <span className="text-slate-400">
                {t("jobs:jobs.minExperience")}
              </span>
              <span className="text-white">
                {job.requirements.minExperience} {t("common.week")}s
              </span>
            </div>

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
            onClick={handleApply}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-sm bg-indigo-600 px-4 py-3 font-bold text-white shadow-lg shadow-indigo-900/50 transition-all hover:bg-indigo-500 active:scale-95"
          >
            {t("jobs:jobs.applyButton")}
          </button>
          <button
            className="flex min-w-12 items-center justify-center rounded-sm text-blue-400"
            type="button"
          >
            <Bookmark
              size={30}
              fill="transparent"
              // TODO: {isFavorite ? "currentColor" : "transparent"}
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export default JobOfferCard;
