import { useGameStore } from "../../store/useGameStore";
import { WeekReportCard, WeekReportChip } from "./WeekReportCard";
import WeekWarningModal from "./WeekWarningModal";

/**
 * Shows the Advance Week recap for the current stage (GDD 05 · Week transition):
 * the card while a routine report is open, the chip once it has collapsed, and
 * the blocking warning modal for a warning week. Nothing shows while the
 * sequence animates, and a Career Scorecard hides the recap entirely.
 */
const WeekRecapDisplay = () => {
  const lastWeekRecap = useGameStore((state) => state.lastWeekRecap);
  const stage = useGameStore((state) => state.weekPresentation.stage);
  const hasActiveScorecard = useGameStore(
    (state) => state.activeScorecard !== null,
  );

  if (!lastWeekRecap || hasActiveScorecard) {
    return null;
  }

  if (stage === "modal") {
    return <WeekWarningModal recap={lastWeekRecap} />;
  }
  if (stage === "card") {
    return <WeekReportCard recap={lastWeekRecap} />;
  }
  if (stage === "chip") {
    return <WeekReportChip recap={lastWeekRecap} />;
  }
  return null;
};

export default WeekRecapDisplay;
