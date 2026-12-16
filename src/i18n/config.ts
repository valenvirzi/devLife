import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import enCommon from "../locales/en/common.json";
import enJobs from "../locales/en/jobs.json";
import enCourses from "../locales/en/courses.json";
import enEvents from "../locales/en/events.json";
import enAchievements from "../locales/en/achievements.json";
import enTutorial from "../locales/en/tutorial.json";
import enErrors from "../locales/en/errors.json";
import enShop from "../locales/en/shop.json";
import enPerks from "../locales/en/perks.json";
import enCareer from "../locales/en/career.json";
import enMinigames from "../locales/en/minigames.json";

import esCommon from "../locales/es/common.json";
import esJobs from "../locales/es/jobs.json";
import esCourses from "../locales/es/courses.json";
import esEvents from "../locales/es/events.json";
import esAchievements from "../locales/es/achievements.json";
import esTutorial from "../locales/es/tutorial.json";
import esErrors from "../locales/es/errors.json";
import esShop from "../locales/es/shop.json";
import esPerks from "../locales/es/perks.json";
import esCareer from "../locales/es/career.json";
import esMinigames from "../locales/es/minigames.json";
import {
  GAME_STORAGE_KEY,
  parseStoredEnvelope,
} from "../gameEngine/persistence";
import { DEFAULT_LANGUAGE, type SupportedLanguage } from "../gameEngine/initialRun";

const resources = {
  en: {
    common: enCommon,
    jobs: enJobs,
    courses: enCourses,
    events: enEvents,
    achievements: enAchievements,
    tutorial: enTutorial,
    errors: enErrors,
    shop: enShop,
    perks: enPerks,
    career: enCareer,
    minigames: enMinigames,
  },
  es: {
    common: esCommon,
    jobs: esJobs,
    courses: esCourses,
    events: esEvents,
    achievements: esAchievements,
    tutorial: esTutorial,
    errors: esErrors,
    shop: esShop,
    perks: esPerks,
    career: esCareer,
    minigames: esMinigames,
  },
};

function getInitialLanguage(): SupportedLanguage {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  try {
    const raw = window.localStorage.getItem(GAME_STORAGE_KEY);
    const envelope = parseStoredEnvelope(raw);
    const state = envelope?.state;
    if (
      state &&
      typeof state === "object" &&
      "language" in state &&
      (state.language === "en" || state.language === "es")
    ) {
      return state.language;
    }
  } catch {
    // Ignore storage access errors and use fallback language
  }
  return DEFAULT_LANGUAGE;
}

const initialLanguage = getInitialLanguage();

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: DEFAULT_LANGUAGE,
    lng: initialLanguage,
    ns: [
      "common",
      "jobs",
      "courses",
      "events",
      "achievements",
      "tutorial",
      "errors",
      "shop",
      "perks",
      "career",
      "minigames",
    ],
    defaultNS: "common",
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
    },
  });

export default i18n;
