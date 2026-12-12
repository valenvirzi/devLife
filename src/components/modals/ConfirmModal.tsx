import { AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "danger" | "warning";
  onConfirm: () => void;
  onCancel: () => void;
}

const CONFIRM_BUTTON_STYLES: Record<
  NonNullable<ConfirmModalProps["variant"]>,
  string
> = {
  default: "bg-button text-button-text",
  danger: "bg-error text-white",
  warning: "bg-warning text-background",
};

const ConfirmModal = ({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = "default",
  onConfirm,
  onCancel,
}: ConfirmModalProps) => {
  const { t } = useTranslation();

  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={title} size="sm">
      <div className="flex items-start gap-3">
        {(variant === "danger" || variant === "warning") && (
          <AlertTriangle
            className={`mt-0.5 h-5 w-5 shrink-0 ${variant === "danger" ? "text-error" : "text-warning"}`}
            aria-hidden="true"
          />
        )}
        <p className="text-text-muted text-sm whitespace-pre-line text-pretty">
          {message}
        </p>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="border-border bg-background text-text hover:bg-background/80 cursor-pointer rounded-sm border px-4 py-2 text-sm font-semibold transition-all active:scale-95"
        >
          {cancelLabel ?? t("common.cancel")}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`cursor-pointer rounded-sm px-4 py-2 text-sm font-semibold transition-all hover:brightness-110 active:scale-95 ${CONFIRM_BUTTON_STYLES[variant]}`}
        >
          {confirmLabel ?? t("common.confirm")}
        </button>
      </div>
    </Modal>
  );
};

export default ConfirmModal;
