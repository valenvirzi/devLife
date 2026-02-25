import { createFileRoute } from "@tanstack/react-router";
import { ThemeSwitcher } from "../components/settings/ThemeSwitcher";
import {
  ThemeAwareCard,
  ThemeDebugInfo,
} from "../examples/ThemeSystemExamples";
import ResetGameBtn from "../components/settings/ResetGameBtn";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  // TODO: Finish this page
  const { t } = useTranslation();
  return (
    <main className="flex flex-col gap-2 p-5">
      <h2 className="text-xl font-bold">{t("settings.settings")}</h2>
      <ResetGameBtn />
      <ThemeSwitcher />
      <ThemeAwareCard />
      <ThemeDebugInfo />
    </main>
  );
}
