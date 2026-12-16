import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFocusTrap } from "../../hooks/useFocusTrap";

export interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  title?: string;
  description?: string;
  showCloseButton?: boolean;
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps["size"]>, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
};

const Modal = ({
  isOpen,
  onClose,
  title,
  description,
  showCloseButton = true,
  closeOnBackdropClick = true,
  closeOnEscape = true,
  size = "md",
  children,
}: ModalProps) => {
  const { t } = useTranslation();
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, isOpen, {
    onEscape: closeOnEscape && onClose ? onClose : undefined,
  });

  if (!isOpen) return null;

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (
      closeOnBackdropClick &&
      onClose &&
      event.target === event.currentTarget
    ) {
      onClose();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`ui-modal relative flex max-h-[90vh] w-full flex-col gap-4 overflow-y-auto p-5 outline-none ${SIZE_CLASSES[size]}`}
      >
        {(title || (showCloseButton && onClose)) && (
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              {title && (
                <h2 id={titleId} className="text-lg font-bold tracking-tight">
                  {title}
                </h2>
              )}
              {description && (
                <p
                  id={descriptionId}
                  className="text-text-muted text-sm whitespace-pre-line text-pretty"
                >
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label={t("common.close")}
                className="text-text-muted hover:text-text hover:bg-background/60 flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
