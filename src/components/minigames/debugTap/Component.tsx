import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import ProgressBar from "../../ProgressBar";
import { Pressable } from "../../motion/Pressable";
import type { MinigameComponentProps } from "../types";
import { debugTapPerformance } from "./score";

/** Trivial test minigame (dev flag only): proves the framework pipeline. */
const DebugTap = ({ params, durationMs, onFinish }: MinigameComponentProps) => {
  const { t } = useTranslation("minigames");
  const target = Number(params.targetTaps) || 10;
  const [taps, setTaps] = useState(0);
  const tapsRef = useRef(0);
  const finishedRef = useRef(false);

  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish(debugTapPerformance(tapsRef.current, target));
  };

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      onFinish(debugTapPerformance(tapsRef.current, target));
    }, durationMs);
    return () => window.clearTimeout(timeout);
  }, [durationMs, onFinish, target]);

  const handleTap = () => {
    if (finishedRef.current) return;
    tapsRef.current += 1;
    setTaps(tapsRef.current);
    if (tapsRef.current >= target) finish();
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ProgressBar current={taps} max={target} color="bg-primary" height="h-4" />
      <span className="font-mono text-sm">{t("debugTap.taps", { count: taps, target })}</span>
      <Pressable
        type="button"
        onClick={handleTap}
        className="ui-button-primary h-24 w-full max-w-xs cursor-pointer text-lg font-bold"
      >
        {t("debugTap.tap")}
      </Pressable>
    </div>
  );
};

export default DebugTap;
