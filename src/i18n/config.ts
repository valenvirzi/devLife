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

import esCommon from "../locales/es/common.json";
import esJobs from "../locales/es/jobs.json";
import esCourses from "../locales/es/courses.json";
import esEvents from "../locales/es/events.json";
import esAchievements from "../locales/es/achievements.json";
import esTutorial from "../locales/es/tutorial.json";
import esErrors from "../locales/es/errors.json";
import esShop from "../locales/es/shop.json";
import { useGameStore } from "../store/useGameStore";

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
  },
};

const { language } = useGameStore.getState();

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    lng: language,
    ns: [
      "common",
      "jobs",
      "courses",
      "events",
      "achievements",
      "tutorial",
      "errors",
      "shop",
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
