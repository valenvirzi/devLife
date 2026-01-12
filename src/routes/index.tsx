import MainStatsSection from "../components/MainStatsSection";
import JobSection from "../components/JobSection";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="bg-gradient-to-r from-slate-800 to-slate-900 text-white">
      <section className="flex flex-col gap-5 p-5">
        <MainStatsSection />
        <hr className="border-slate-700" />
        <JobSection />
        <hr className="border-slate-700" />
      </section>
    </div>
  );
}
