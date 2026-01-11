import GameJobCard from "./components/AI_GENERATED_UIs";
import CircularProgressChart from "./components/CircularProgressChart";
import ProgressBar from "./components/ProgressBar";
import JobTask from "./components/JobTask";
import { useGameStore } from "./store/useGameStore";
import { getXpForNextLevel } from "./utils/xpFormulas";

// Today is your 18th birthday, and with the money your family gifted you and
// some of your life savings you decided to buy yourself a computer
// to start learning how to program.
function App() {
  const {
    player,
    currentJob,
    currentJobTask,
    availableJobs,
    currentWeek,
    changePlayerName,
    updateJobSearchResults,
  } = useGameStore();

  const mainStats = [
    {
      label: "Energy",
      value: player.currentEnergy,
      projected: Math.max(
        Math.min(
          player.currentEnergy + player.energyRecovery,
          player.energyMax,
        ),
        0,
      ),
      max: player.energyMax,
      icon: "../public/energy.svg",
      color: "text-yellow-300",
    },
    {
      label: "Mental",
      value: player.currentMental,
      projected: Math.max(
        Math.min(
          player.currentMental +
            player.mentalRecovery -
            (currentJob?.statImpact.mental || 0),
          player.mentalMax,
        ),
        0,
      ),
      max: player.mentalMax,
      icon: "../public/mental.svg",
      color: "text-rose-300",
    },
  ];

  const handleEdit = () => {
    const newName = prompt("Enter your new name:", player.name);
    if (newName && newName.trim() !== "") {
      changePlayerName(newName.trim());
    }
  };

  const handleUpdateJobs = () => {
    updateJobSearchResults(player);
  };

  return (
    <div className="bg-gradient-to-r from-slate-800 to-slate-900 text-white">
      <section className="flex items-stretch justify-between border-b border-slate-700 p-5">
        <div className="">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">{player.name}</h1>
            <button
              className="flex items-center justify-center p-0.5 hover:cursor-pointer"
              type="button"
              onClick={handleEdit}
            >
              <img className="w-4" src="../public/edit.svg" alt="Edit" />
            </button>
          </div>
          <div className="mt-1 flex items-center gap-2 font-mono text-sm text-blue-300">
            <span>Lv.{player.level}</span>
            <span>
              Xp:{player.currentXp}/
              <span className="text-blue-400">
                {getXpForNextLevel(player.level)}
              </span>
            </span>
          </div>
          <ProgressBar
            color="bg-blue-400"
            height="h-3"
            percentage={Math.min(
              100,
              Math.max(
                0,
                (player.currentXp / getXpForNextLevel(player.level)) * 100,
              ),
            )}
          />
        </div>
        <div className="flex flex-col justify-around">
          <div className="text-right font-mono text-xl font-bold text-emerald-400">
            ${player.money}
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span>Current week: {currentWeek}</span>
          </div>
        </div>
      </section>
      <section className="flex flex-col gap-5 p-5">
        <div className="flex flex-col gap-4">
          {mainStats.map((stat) => (
            <CircularProgressChart
              key={stat.label}
              value={stat.value}
              projected={stat.projected}
              max={stat.max}
              color={stat.color}
              icon={stat.icon}
              label={stat.label}
            />
          ))}
        </div>
        <hr className="border-slate-700" />

        <div className="flex flex-col items-center gap-2">
          {currentJob ? (
            <div className="flex flex-col gap-2">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-medium tracking-wider text-slate-500 uppercase">
                    Your Job
                  </h3>
                  {currentJob.isRemote && (
                    <div className="grid content-center rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 pb-1.5">
                      <span className="text-xs leading-none text-emerald-400">
                        Remote
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex justify-between">
                  <h2 className="text-lg font-bold tracking-tight text-white">
                    {currentJob?.title}
                    <span className="text-lg opacity-50">
                      {" "}
                      - {currentJob?.seniorityLevel}
                    </span>
                  </h2>
                </div>
              </div>
              {currentJobTask && <JobTask task={currentJobTask} />}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className="text-sm text-slate-500">
                You are currently unemployed.
              </p>
              <button type="button">Look for jobs</button>
            </div>
          )}
        </div>
        <hr className="border-slate-700" />
      </section>
      <div>
        <div>
          <h2>Available Job Offers:</h2>
          <button
            className="flex items-center justify-center p-1 hover:cursor-pointer"
            type="button"
            onClick={handleUpdateJobs}
          >
            <img
              className="w-4"
              src="../public/update.svg"
              alt="Update Job Search"
            />
          </button>
        </div>
        <ul className="flex gap-2">
          {availableJobs.map((job) => {
            return <GameJobCard key={job.id} job={job} />;
          })}
        </ul>
      </div>
    </div>
  );
}

export default App;
