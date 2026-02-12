import MainStatsSection from "../components/index/MainStatsSection";
import IndexJobSection from "../components/index/IndexJobSection";
import { createFileRoute } from "@tanstack/react-router";
import IndexCourseSection from "../components/index/IndexCourseSection";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <main>
      <section className="flex flex-col gap-5 p-5">
        <MainStatsSection />
        <hr className="border-border" />
        <IndexCourseSection />
        <hr className="border-border" />
        <IndexJobSection />
        <hr className="border-border" />
      </section>
    </main>
  );
}
