import { useTranslation } from "react-i18next";

const MAX_DIFFICULTY = 5;

const DifficultyIndicator = ({ difficulty }: { difficulty: number }) => {
  const { t } = useTranslation();

  let bgColor = "";
  switch (difficulty) {
    case 1:
      bgColor = "bg-success";
      break;
    case 2:
      bgColor = "bg-accent";
      break;
    case 3:
      bgColor = "bg-warning";
      break;
    case 4:
      bgColor = "bg-warning";
      break;
    case 5:
      bgColor = "bg-error";
      break;
    default:
      bgColor = "bg-border";
  }

  return (
    <div
      role="img"
      aria-label={t("courses:courses.difficultyAria", {
        level: difficulty,
        max: MAX_DIFFICULTY,
        defaultValue: `Difficulty ${difficulty} of ${MAX_DIFFICULTY}`,
      })}
      className="flex items-center gap-1"
    >
      {Array.from({ length: MAX_DIFFICULTY }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`aspect-square h-3.5 w-3.5 rounded-full ${
            i < difficulty ? bgColor : "bg-border/60"
          }`}
        />
      ))}
    </div>
  );
};

export default DifficultyIndicator;
