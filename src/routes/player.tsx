import { createFileRoute } from "@tanstack/react-router";
import ResetGameBtn from "../components/ResetGameBtn";

export const Route = createFileRoute("/player")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <main className="flex flex-col items-stretch p-5">
      <div></div>
      <ResetGameBtn />
    </main>
  );
}
