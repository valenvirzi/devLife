import { createFileRoute } from "@tanstack/react-router";
import { ThemeSwitcher } from "../components/settings/ThemeSwitcher";
import {
  ThemeAwareCard,
  ThemeDebugInfo,
} from "../examples/ThemeSystemExamples";

export const Route = createFileRoute("/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <main className="flex flex-col gap-2 p-5">
      <div>Hello "/settings"!</div>
      <ThemeSwitcher />
      <ThemeAwareCard />
      <ThemeDebugInfo />
    </main>
  );
}
