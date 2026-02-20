import { useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react";
import {
  useToastStore,
  type ToastItem,
  type ToastType,
} from "../store/useToastStore";

const TOAST_DURATION = 3500; // in ms

const iconMap: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle2 className="text-success h-5 w-5 shrink-0" />,
  error: <XCircle className="text-error h-5 w-5 shrink-0" />,
  warning: <AlertTriangle className="text-warning h-5 w-5 shrink-0" />,
  info: <Info className="text-accent h-5 w-5 shrink-0" />,
};

const borderMap: Record<ToastType, string> = {
  success: "border-success",
  error: "border-error",
  warning: "border-warning",
  info: "border-accent",
};

const SingleToast = ({
  toastItem,
  onRemove,
}: {
  toastItem: ToastItem;
  onRemove: (id: string) => void;
}) => {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toastItem.id), TOAST_DURATION);
    return () => clearTimeout(timer);
  }, [toastItem.id, onRemove]);

  return (
    <div
      className={`bg-surface text-text flex w-72 items-center justify-between gap-3 rounded-lg border-l-4 p-4 shadow-lg ${borderMap[toastItem.type]}`}
    >
      {iconMap[toastItem.type]}
      <p className="flex-1 text-sm">{toastItem.message}</p>
      <button
        onClick={() => onRemove(toastItem.id)}
        className="text-text-muted hover:text-text cursor-pointer transition-colors"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

const ToastContainer = () => {
  const { toasts, removeToast } = useToastStore();
  const handleRemove = useCallback(
    (id: string) => removeToast(id),
    [removeToast],
  );

  return createPortal(
    <div className="fixed right-4 bottom-20 z-50 flex flex-col items-end gap-2">
      {toasts.map((toastItem) => (
        <SingleToast
          key={toastItem.id}
          toastItem={toastItem}
          onRemove={handleRemove}
        />
      ))}
    </div>,
    document.body,
  );
};

export default ToastContainer;
