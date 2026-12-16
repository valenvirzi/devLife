import AgendaCard from "../components/index/AgendaCard";
import IndexJobSection from "../components/index/IndexJobSection";
import { createFileRoute } from "@tanstack/react-router";
import CareerGoalCard from "../components/career/CareerGoalCard";
import IndexCourseSection from "../components/index/IndexCourseSection";
import WeeklyOutlookCard from "../components/index/WeeklyOutlookCard";
import ConsumablesInventoryStrip from "../components/shop/ConsumablesInventoryStrip";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <main>
      <section className="flex flex-col gap-5 px-5 py-4">
        <AgendaCard />
        <CareerGoalCard />
        <WeeklyOutlookCard />
        <ConsumablesInventoryStrip context="dashboard" />
        <hr className="border-border" />
        <IndexCourseSection />
        <hr className="border-border" />
        <IndexJobSection />
        <hr className="border-border" />
      </section>
    </main>
  );
}
