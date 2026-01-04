import type { Job } from "../gameEngine/interfaces/Job";
import { Brain, Briefcase, Clock, TrendingUp, Users, Zap } from "lucide-react";
import { useGameStore } from "../store/useGameStore";

// Helper to format currency
const formatMoney = (amount: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumSignificantDigits: 3,
  }).format(amount);
};

// Helper to render skill tags
const SkillTag = ({ name, level }: { name: string; level: number }) => (
  <div className="flex items-center justify-between rounded border border-slate-700 bg-slate-800 px-2 py-1 text-xs">
    <span className="mr-2 text-slate-300 capitalize">{name}</span>
    <span className="font-mono font-bold text-cyan-400">Lv.{level}</span>
  </div>
);

const GameJobCard = ({ job }: { job: Job }) => {
  const { updateCurrentJob, generateNewJobTask } = useGameStore();

  const handleApply = () => {
    updateCurrentJob(job);
    generateNewJobTask();
  };
  // Calculate total salary with modifier
  const finalSalary = job.salary * job.salaryModifier;
  const isContract = !!job.duration;

  return (
    <div className="relative w-full max-w-md overflow-hidden rounded-xl border-2 border-slate-700 bg-slate-900 font-sans text-slate-100 shadow-2xl">
      {/* 1. HEADER: Role & Company */}
      <div className="border-b border-slate-700 bg-gradient-to-r from-slate-800 to-slate-900 px-4 py-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-start justify-between">
            <span className="text-lg font-medium opacity-50">
              {job.seniorityLevel}
            </span>
            <div className="text-right">
              <div className="font-mono text-xl font-bold text-emerald-400">
                {formatMoney(finalSalary)}
                <span className="text-xs text-slate-500">/week</span>
              </div>
              {isContract && (
                <div className="mt-1 flex items-center justify-end gap-1 text-xs text-amber-400">
                  <Clock size={12} /> {job.duration} weeks
                </div>
              )}
            </div>
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">
              {job.title}
            </h2>
            <div className="mt-1 flex items-center gap-2 text-sm text-slate-400">
              <Briefcase size={14} />
              <span>{job.company}</span>
              {job.isRemote && (
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-400">
                  Remote
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. STATS GRID: The Cost/Benefit Analysis */}
      <div className="grid grid-cols-2 divide-x divide-slate-700 border-b border-slate-700 bg-slate-800/50">
        {/* Costs (Impacts) */}
        <div className="space-y-2 p-4">
          <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Per Turn Impact
          </p>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-rose-300">
              <Brain size={16} /> Mental
            </div>
            <span
              className={`font-mono font-bold ${job.statImpact.mental < 0 ? "text-rose-400" : "text-emerald-400"}`}
            >
              {job.statImpact.mental > 0 ? "+" : ""}
              {job.statImpact.mental}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-yellow-300">
              <Zap size={16} /> Energy
            </div>
            <span
              className={`font-mono font-bold ${job.statImpact.energy < 0 ? "text-rose-400" : "text-emerald-400"}`}
            >
              {job.statImpact.energy > 0 ? "+" : ""}
              {job.statImpact.energy}
            </span>
          </div>
        </div>

        {/* Benefits (Learning/Growth) */}
        <div className="space-y-2 p-4">
          <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Growth Bonuses
          </p>

          {job.statImpact.learningSkills ? (
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-blue-300">
                <TrendingUp size={16} /> XP boost
              </div>
              <span className="font-mono font-bold text-blue-400">
                +{job.statImpact.learningSkills}%
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-600 italic">No skill bonus</div>
          )}

          {job.promotions && job.promotions.length > 0 && (
            <div className="mt-2 border-t border-slate-700 pt-2">
              <p className="mb-1 text-xs text-slate-400">Promotes to:</p>
              <p className="truncate text-xs font-medium text-emerald-300">
                {job.promotions[0]}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* 3. REQUIREMENTS (The "Can I apply?" check) */}
        <div>
          <div className="mb-3 flex items-end justify-between">
            <h3 className="text-sm font-semibold text-slate-300 uppercase">
              Requirements
            </h3>
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <Users size={12} />
              <span>{job.otherApplicants} applicants</span>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-slate-700/50 bg-slate-800/50 p-3">
            {/* Years XP */}
            <div className="flex items-center justify-between border-b border-slate-700 pb-2 text-sm">
              <span className="text-slate-400">Min. Experience</span>
              <span className="font-mono text-white">
                {job.requirements.minExperience} Weeks
              </span>
            </div>

            {/* Skills Grid */}
            <div className="flex flex-wrap gap-2">
              {/* Render Languages */}
              {job.requirements.languages &&
                Object.entries(job.requirements.languages).map(([key, val]) => {
                  if (val <= 0) {
                    return null;
                  } else {
                    return <SkillTag key={key} name={key} level={val} />;
                  }
                })}
              {/* Render Frameworks */}
              {job.requirements.frameworks &&
                Object.entries(job.requirements.frameworks).map(
                  ([key, val]) => {
                    if (val <= 0) {
                      return null;
                    } else {
                      return <SkillTag key={key} name={key} level={val} />;
                    }
                  },
                )}
              {/* Render Specializations */}
              {job.requirements.specializations &&
                Object.entries(job.requirements.specializations).map(
                  ([key, val]) => {
                    if (val <= 0) {
                      return null;
                    } else {
                      return <SkillTag key={key} name={key} level={val} />;
                    }
                  },
                )}
            </div>
          </div>
        </div>

        {/* 4. DESCRIPTION (Flavor Text) */}
        <p className="rounded border-l-2 border-slate-600 bg-slate-800 p-3 text-sm leading-relaxed text-slate-400 italic">
          "{job.description}"
        </p>

        {/* 5. ACTION BUTTON */}
        <button
          onClick={handleApply}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 font-bold text-white shadow-lg shadow-indigo-900/50 transition-all hover:bg-indigo-500 active:scale-95"
        >
          Apply Now
          <span className="rounded bg-indigo-800 px-2 py-0.5 text-xs font-normal opacity-70">
            -10 Energy
          </span>
        </button>
      </div>
    </div>
  );
};

export default GameJobCard;
