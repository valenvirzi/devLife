import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/jobs")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-5 text-white">
      <h2 className="text-lg font-bold">Available Jobs</h2>
      <div></div>
    </div>
  );
}
