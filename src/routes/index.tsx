import MainStatsSection from "../components/MainStatsSection";
import JobSection from "../components/JobSection";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <main>
      <section className="flex flex-col gap-5 p-5">
        <MainStatsSection />
        <hr className="border-slate-700" />
        <JobSection />
        <hr className="border-slate-700" />
      </section>
    </main>
  );
}
