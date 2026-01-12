import { useGameStore } from "../store/useGameStore";
import MainStatsSection from "../components/MainStatsSection";
import JobSection from "../components/JobSection";
import JobOfferCard from "../components/JobOfferCard";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

function RouteComponent() {
  const { player, availableJobs, updateJobSearchResults } = useGameStore();

  const handleUpdateJobs = () => {
    updateJobSearchResults(player);
  };

  return (
    <div className="bg-gradient-to-r from-slate-800 to-slate-900 text-white">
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
            <img className="w-4" src="/update.svg" alt="Update Job Search" />
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {availableJobs.map((job) => {
            return <JobOfferCard key={job.id} job={job} />;
          })}
        </ul>
      </div>
    </div>
  );
}
