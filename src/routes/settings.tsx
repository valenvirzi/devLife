import { createFileRoute } from "@tanstack/react-router";
import { ThemeSwitcher } from "../components/settings/ThemeSwitcher";
import {
  ThemeAwareCard,
  ThemeDebugInfo,
} from "../examples/ThemeSystemExamples";
import ResetGameBtn from "../components/settings/ResetGameBtn";

export const Route = createFileRoute("/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  // TODO: Finish this page
  return (
    <main className="flex flex-col gap-2 p-5">
      <div>Hello "/settings"!</div>
      <ResetGameBtn />
      <ThemeSwitcher />
      <ThemeAwareCard />
      <ThemeDebugInfo />
    </main>
  );
}
