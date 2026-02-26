import { useTranslation } from "react-i18next";
import { useGameStore } from "../../store/useGameStore";

const LanguageSwitcher = () => {
  const { t } = useTranslation();
  const { language, setLanguage } = useGameStore();

  const languages = [
    { code: "en", name: "English", icon: "uk" },
    { code: "es", name: "Español", icon: "es" },
  ];

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-lg font-semibold">{t("common.languages")}</h3>
      <div className="flex flex-wrap gap-2">
        {languages.map((lang) => {
          const isSelected = language === lang.code;
          return (
            <button
              key={lang.code}
              className={`flex flex-1 basis-32 cursor-pointer items-center gap-2 rounded-sm border px-4 py-3 text-sm font-medium transition-all ${
                isSelected ? "ring" : "opacity-70 hover:opacity-90"
              }`}
              type="button"
              onClick={() => {
                if (!isSelected) {
                  setLanguage(lang.code as "en" | "es");
                }
              }}
            >
              <img
                className="h-6 w-6"
                src={`/${lang.icon}.svg`}
                alt={lang.name}
              />
              <span>{lang.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LanguageSwitcher;
