import { CreditCard, Tag } from "lucide-react";
import { useTranslation } from "react-i18next";

interface CoursesCategorySelectorProps {
  shownCategory: "free" | "paid";
  setShownCategory: (category: "free" | "paid") => void;
}

const CoursesCategorySelector = ({
  shownCategory,
  setShownCategory,
}: CoursesCategorySelectorProps) => {
  const { t } = useTranslation();

  return (
    <div className="bg-muted border-text-muted relative flex w-full rounded-lg border p-1">
      <div
        className={`bg-primary absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-md transition-all duration-200 ease-in-out ${
          shownCategory === "paid" ? "left-[calc(50%+2px)]" : "left-1"
        }`}
      />
      <button
        type="button"
        className={`relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 transition-colors duration-200 ${
          shownCategory === "free"
            ? "text-button-text"
            : "text-text-muted hover:text-text"
        }`}
        onClick={() => setShownCategory("free")}
      >
        <Tag className="h-5 w-5" />
        <span className="font-semibold">{t("courses:courses.free")}</span>
      </button>
      <button
        type="button"
        className={`relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 transition-colors duration-200 ${
          shownCategory === "paid"
            ? "text-button-text"
            : "text-text-muted hover:text-text"
        }`}
        onClick={() => setShownCategory("paid")}
      >
        <CreditCard className="h-5 w-5" />
        <span className="font-semibold">{t("courses:courses.paid")}</span>
      </button>
    </div>
  );
};

export default CoursesCategorySelector;
