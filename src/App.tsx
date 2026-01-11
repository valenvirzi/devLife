import GameJobCard from "./components/AI_GENERATED_UIs";
import ProgressBar from "./components/ProgressBar";
import { useGameStore } from "./store/useGameStore";
import { getXpForNextLevel } from "./utils/xpFormulas";
import MainStatsSection from "./components/MainStatsSection";
import JobSection from "./components/JobSection";

// Today is your 18th birthday, and with the money your family gifted you and
// some of your life savings you decided to buy yourself a computer
// to start learning how to program.
function App() {
  const {
    player,
    availableJobs,
    currentWeek,
    changePlayerName,
    updateJobSearchResults,
  } = useGameStore();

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
              <img className="w-4" src="/edit.svg" alt="Edit" />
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
        <MainStatsSection />
        <hr className="border-slate-700" />
        <JobSection />
        <hr className="border-slate-700" />
      </section>
      <div className="p-5">
        <div className="flex">
          <h2>Available Job Offers:</h2>
          <button
            className="flex items-center justify-center p-1 hover:cursor-pointer"
            type="button"
            onClick={handleUpdateJobs}
          >
            <img
              className="w-4"
              src="/update.svg"
              alt="Update Job Search"
            />
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {availableJobs.map((job) => {
            return <GameJobCard key={job.id} job={job} />;
          })}
        </ul>
      </div>
    </div>
  );
}

export default App;
