import { createFileRoute } from "@tanstack/react-router";
import { useGameStore } from "../store/useGameStore";
import JobOfferCard from "../components/JobOfferCard";

export const Route = createFileRoute("/jobs")({
  component: RouteComponent,
});

function RouteComponent() {
  const { player, availableJobs, updateJobSearchResults } = useGameStore();

  const handleUpdateJobs = () => {
    updateJobSearchResults(player);
  };

  return (
    <div className="flex min-h-screen flex-col gap-2 bg-gradient-to-r from-slate-800 to-slate-900 p-5 text-white">
      <h2 className="text-lg font-bold">Job Search</h2>
      {availableJobs.length === 0 ? (
        <p className="text-sm text-pretty text-slate-500">
          No jobs currently available, try searching for new jobs.
        </p>
      ) : null}

      <button
        className={`flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded bg-indigo-600 p-2 text-sm text-white shadow-lg shadow-indigo-900/50 transition-all hover:bg-indigo-500 active:scale-95`}
        type="button"
        onClick={handleUpdateJobs}
      >
        <span className="font-bold">Search for jobs</span>
        <div className="rounded-sm bg-indigo-300/20 p-1 px-1.5 font-bold">
          <span className="">1</span>
          <span className="">/3</span>
        </div>
      </button>
      <ul className="flex flex-col gap-2">
        {availableJobs.map((job) => {
          return <JobOfferCard key={job.id} job={job} />;
        })}
      </ul>
    </div>
  );
}
