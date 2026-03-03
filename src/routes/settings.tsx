import { createFileRoute } from "@tanstack/react-router";
import { ThemeSwitcher } from "../components/settings/ThemeSwitcher";
import ResetGameBtn from "../components/settings/ResetGameBtn";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/settings/LanguageSwitcher";

export const Route = createFileRoute("/settings")({
  component: RouteComponent,
});

function RouteComponent() {
  // TODO: Finish this page
  const { t } = useTranslation();
  return (
    <main className="flex flex-col gap-4 px-5 py-4">
      <h2 className="text-xl font-bold">{t("settings.settings")}</h2>
      <ThemeSwitcher />
      <hr className="border-border" />
      <LanguageSwitcher />
      <hr className="border-border" />
      <ResetGameBtn />
    </main>
  );
}
