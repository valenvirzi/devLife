import { BookSearch, CodeXml, Layers } from "lucide-react";

type SkillCategory = "languages" | "frameworks" | "specializations";

interface SkillsCategorySelectorProps {
  shownCategory: SkillCategory;
  setShownCategory: (category: SkillCategory) => void;
}

const SkillsCategorySelector = ({
  shownCategory,
  setShownCategory,
}: SkillsCategorySelectorProps) => {
  const getSliderPosition = () => {
    switch (shownCategory) {
      case "languages":
        return "left-1";
      case "frameworks":
        return "left-[calc(33.333%+1px)]";
      case "specializations":
        return "left-[calc(66.666%+2px)]";
    }
  };

  return (
    <div className="bg-muted border-text-muted relative flex w-full rounded-lg border p-1">
      <div
        className={`bg-primary absolute top-1 bottom-1 w-[calc(33.333%-4px)] rounded-md transition-all duration-200 ease-in-out ${getSliderPosition()}`}
      />
      <button
        type="button"
        className={`relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 transition-colors duration-200 ${
          shownCategory === "languages"
            ? "text-button-text"
            : "text-text-muted hover:text-text"
        }`}
        onClick={() => setShownCategory("languages")}
      >
        <CodeXml className="h-5 w-5" />
      </button>
      <button
        type="button"
        className={`relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 transition-colors duration-200 ${
          shownCategory === "frameworks"
            ? "text-button-text"
            : "text-text-muted hover:text-text"
        }`}
        onClick={() => setShownCategory("frameworks")}
      >
        <Layers className="h-5 w-5" />
      </button>
      <button
        type="button"
        className={`relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md py-2 transition-colors duration-200 ${
          shownCategory === "specializations"
            ? "text-button-text"
            : "text-text-muted hover:text-text"
        }`}
        onClick={() => setShownCategory("specializations")}
      >
        <BookSearch className="h-5 w-5" />
      </button>
    </div>
  );
};

export default SkillsCategorySelector;
