import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PersistedGameState } from "../../gameEngine/initialRun";
import {
  buildSaveFilename,
  exportSaveToJson,
  parseSaveImport,
  type SaveImportSummary,
} from "../../gameEngine/saveTransfer";
import { useGameStore } from "../../store/useGameStore";
import { ConfirmModal } from "../modals";

interface PendingImport {
  state: PersistedGameState;
  summary: SaveImportSummary;
}

/**
 * Export current save as a versioned JSON file and import a save with
 * validation, migration, and a summary confirmation modal before applying.
 */
export function SaveTransferControls() {
  const { t } = useTranslation();
  const importSave = useGameStore((state) => state.importSave);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(
    null,
  );
  const [statusMessage, setStatusMessage] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const handleExport = () => {
    const json = exportSaveToJson(useGameStore.getState());
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = buildSaveFilename();
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setStatusMessage({
      tone: "success",
      text: t("settings.data.exportSuccess"),
    });
  };

  const handleFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input so selecting the same file again still triggers onChange.
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseSaveImport(text);
      if (!result.ok) {
        setPendingImport(null);
        setStatusMessage({
          tone: "error",
          text: t(`settings.data.importErrors.${result.error}`),
        });
        return;
      }
      setStatusMessage(null);
      setPendingImport({ state: result.state, summary: result.summary });
    } catch {
      setPendingImport(null);
      setStatusMessage({
        tone: "error",
        text: t("settings.data.importErrors.read_failed"),
      });
    }
  };

  const handleConfirmImport = () => {
    if (!pendingImport) return;
    importSave(pendingImport.state);
    setPendingImport(null);
    setStatusMessage({
      tone: "success",
      text: t("settings.data.importSuccess"),
    });
  };

  const confirmMessage = pendingImport
    ? t("settings.data.importConfirmMessage", {
        playerName: pendingImport.summary.playerName,
        week: pendingImport.summary.week,
        level: pendingImport.summary.level,
        money: pendingImport.summary.money.toLocaleString(),
        history: pendingImport.summary.careerHistoryCount,
        themes: pendingImport.summary.unlockedThemesCount,
      })
    : "";

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleExport}
          className="ui-button-secondary flex min-h-11 cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t("settings.data.export")}</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="ui-button-secondary flex min-h-11 cursor-pointer items-center justify-center gap-2 px-4 py-3 text-sm font-semibold"
        >
          <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{t("settings.data.import")}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={(event) => {
          void handleFileSelected(event);
        }}
        className="sr-only"
        aria-label={t("settings.data.import")}
      />

      {statusMessage && (
        <p
          role={statusMessage.tone === "error" ? "alert" : "status"}
          className={`text-sm font-medium ${
            statusMessage.tone === "error" ? "text-error" : "text-success"
          }`}
        >
          {statusMessage.text}
        </p>
      )}

      <ConfirmModal
        isOpen={pendingImport !== null}
        title={t("settings.data.importConfirmTitle")}
        message={confirmMessage}
        confirmLabel={t("settings.data.importConfirmAction")}
        variant="warning"
        onConfirm={handleConfirmImport}
        onCancel={() => setPendingImport(null)}
      />
    </div>
  );
}
