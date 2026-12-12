import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";

export interface InputModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  label: string;
  initialValue?: string;
  placeholder?: string;
  maxLength?: number;
  confirmLabel?: string;
  cancelLabel?: string;
  emptyErrorMessage?: string;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}

const InputModal = ({
  isOpen,
  title,
  description,
  label,
  initialValue = "",
  placeholder,
  maxLength = 32,
  confirmLabel,
  cancelLabel,
  emptyErrorMessage,
  onSubmit,
  onCancel,
}: InputModalProps) => {
  const { t } = useTranslation();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setValue(initialValue);
    setError(null);

    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, initialValue]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      setError(emptyErrorMessage ?? t("common.editPlayerNameEmptyError"));
      inputRef.current?.focus();
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      description={description}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={inputId}
            className="text-text-muted text-xs font-semibold tracking-wider uppercase"
          >
            {label}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={value}
            maxLength={maxLength}
            placeholder={placeholder}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError(null);
            }}
            className="border-border bg-background text-text focus:border-primary rounded-sm border px-3 py-2 text-sm outline-none"
          />
          {error && (
            <p role="alert" className="text-error text-xs font-medium">
              {error}
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="border-border bg-background text-text hover:bg-background/80 cursor-pointer rounded-sm border px-4 py-2 text-sm font-semibold transition-all active:scale-95"
          >
            {cancelLabel ?? t("common.cancel")}
          </button>
          <button
            type="submit"
            className="bg-button text-button-text cursor-pointer rounded-sm px-4 py-2 text-sm font-semibold transition-all hover:brightness-110 active:scale-95"
          >
            {confirmLabel ?? t("common.save")}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default InputModal;
