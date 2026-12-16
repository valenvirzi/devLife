interface ToggleRowProps {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

/** A labelled on/off switch with a hint line, shared by the Settings sections. */
export function ToggleRow({ id, label, hint, checked, disabled, onChange }: ToggleRowProps) {
  return (
    <label
      htmlFor={id}
      className={`flex min-h-11 items-start justify-between gap-3 py-1 ${
        disabled ? "cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <div className="flex flex-col gap-0.5">
        <span className={`font-medium ${disabled ? "text-text-muted" : "text-text"}`}>
          {label}
        </span>
        <p id={`${id}-hint`} className="text-text-muted text-sm">
          {hint}
        </p>
      </div>
      <span className="relative mt-0.5 inline-flex shrink-0 items-center">
        <input
          id={id}
          type="checkbox"
          role="switch"
          aria-describedby={`${id}-hint`}
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span
          aria-hidden="true"
          className={`peer-focus-visible:ring-accent peer-focus-visible:ring-offset-background inline-flex h-6 w-11 items-center rounded-full border p-0.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 ${
            disabled
              ? "border-border bg-surface-subtle"
              : checked
                ? "border-button bg-button"
                : "border-border bg-surface-subtle"
          }`}
        >
          <span
            className={`inline-block h-4.5 w-4.5 rounded-full transition-transform ${
              checked ? "translate-x-5" : "translate-x-0"
            } ${
              disabled
                ? "bg-text-muted"
                : checked
                  ? "bg-button-text"
                  : "bg-text-muted"
            }`}
          />
        </span>
      </span>
    </label>
  );
}
