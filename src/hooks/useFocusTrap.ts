import { useEffect, useRef, type RefObject } from "react";
import { FOCUSABLE_SELECTOR, nextTrapIndex } from "./focusTrap";

interface FocusTrapOptions {
  /** Escape handler; omit for blocking dialogs that must be answered. */
  onEscape?: () => void;
  /** Lock page scroll while active (default true). */
  lockScroll?: boolean;
}

/**
 * Focus trap for a dialog container: moves focus in on open, wraps Tab and
 * Shift+Tab, optionally handles Escape, and returns focus to the trigger on close.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  { onEscape, lockScroll = true }: FocusTrapOptions = {},
): void {
  const escapeRef = useRef(onEscape);
  useEffect(() => {
    escapeRef.current = onEscape;
  }, [onEscape]);
  const hasEscape = onEscape !== undefined;

  useEffect(() => {
    if (!active) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    if (lockScroll) document.body.style.overflow = "hidden";

    const focusables = () =>
      Array.from(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []);

    const first = focusables()[0];
    if (first) first.focus();
    else ref.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && hasEscape && escapeRef.current) {
        event.preventDefault();
        escapeRef.current();
        return;
      }
      if (event.key !== "Tab" || !ref.current) return;
      const list = focusables();
      if (list.length === 0) {
        event.preventDefault();
        ref.current.focus();
        return;
      }
      const target = nextTrapIndex(
        list.length,
        list.indexOf(document.activeElement as HTMLElement),
        event.shiftKey,
      );
      if (target !== null) {
        event.preventDefault();
        list[target].focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (lockScroll) document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [ref, active, hasEscape, lockScroll]);
}
