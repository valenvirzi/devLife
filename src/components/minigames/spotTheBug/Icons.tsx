import type { LookalikePairId } from "./pairs";

interface SpotIconProps {
  pairId: LookalikePairId;
  isBug: boolean;
  className?: string;
}

/**
 * Original dev-themed SVG lookalike pairs.
 * Every pair differs clearly in shape (not just colour) and uses theme tokens
 * via currentColor / Tailwind theme classes so it adapts to Dark, Light, CRT,
 * Neo-Brutalism, and Liquid Glass.
 */
export const SpotIcon = ({ pairId, isBug, className = "h-7 w-7" }: SpotIconProps) => {
  switch (pairId) {
    case "checkVsCross":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-error`}
        >
          <polygon
            points="16,3 29,16 16,29 3,16"
            stroke="currentColor"
            strokeWidth="2.2"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path
            d="M11.5 11.5L20.5 20.5M20.5 11.5L11.5 20.5"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-success`}
        >
          <circle
            cx="16"
            cy="16"
            r="12"
            stroke="currentColor"
            strokeWidth="2.2"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path
            d="M10.5 16.5L14.2 20.2L21.5 12"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "bracesVsMismatch":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-warning`}
        >
          {/* Left curly brace { */}
          <path
            d="M13 6C10.5 6 9.5 7.5 9.5 9.5V13C9.5 14.5 8.2 16 7 16C8.2 16 9.5 17.5 9.5 19V22.5C9.5 24.5 10.5 26 13 26"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Right square bracket ] (mismatched shape) */}
          <path
            d="M19 6H24V26H19"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-primary`}
        >
          {/* Left curly brace { */}
          <path
            d="M13 6C10.5 6 9.5 7.5 9.5 9.5V13C9.5 14.5 8.2 16 7 16C8.2 16 9.5 17.5 9.5 19V22.5C9.5 24.5 10.5 26 13 26"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Right curly brace } */}
          <path
            d="M19 6C21.5 6 22.5 7.5 22.5 9.5V13C22.5 14.5 23.8 16 25 16C23.8 16 22.5 17.5 22.5 19V22.5C22.5 24.5 21.5 26 19 26"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "fileVsCorrupt":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-error`}
        >
          <path
            d="M8 4H19L24 9V28H8V4Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <path d="M19 4V9H24" stroke="currentColor" strokeWidth="2.2" />
          {/* Jagged crack / alert exclamation */}
          <path
            d="M16 13V19"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="16" cy="23" r="1.5" fill="currentColor" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-secondary`}
        >
          <path
            d="M8 4H19L24 9V28H8V4Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <path d="M19 4V9H24" stroke="currentColor" strokeWidth="2.2" />
          <path
            d="M12 15H20M12 19.5H20M12 24H17"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case "parensVsBracket":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-accent`}
        >
          {/* Left paren ( */}
          <path
            d="M13 6C8.5 11 8.5 21 13 26"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Right square bracket ] */}
          <path
            d="M19 6H24V26H19"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-primary`}
        >
          {/* Left paren ( */}
          <path
            d="M13 6C8.5 11 8.5 21 13 26"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          {/* Right paren ) */}
          <path
            d="M19 6C23.5 11 23.5 21 19 26"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case "branchVsBroken":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-error`}
        >
          <circle cx="10" cy="8" r="3" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="10" cy="24" r="3" stroke="currentColor" strokeWidth="2.2" />
          <polygon
            points="22,6 26,10 22,14 18,10"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <path
            d="M10 11V21M19 13L13 19"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeDasharray="2.5 2.5"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-success`}
        >
          <circle cx="10" cy="8" r="3" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="10" cy="24" r="3" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="22" cy="10" r="3" stroke="currentColor" strokeWidth="2.2" />
          <path
            d="M10 11V21M22 13C22 18 10 16 10 21"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case "promptVsAlert":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-warning`}
        >
          <rect
            x="3"
            y="5"
            width="26"
            height="22"
            rx="4"
            stroke="currentColor"
            strokeWidth="2.2"
            fill="currentColor"
            fillOpacity="0.1"
          />
          {/* Reversed chevron < and ! */}
          <path
            d="M14 11L9 16L14 21"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21 11V17"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="21" cy="21" r="1.4" fill="currentColor" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-primary`}
        >
          <rect
            x="3"
            y="5"
            width="26"
            height="22"
            rx="4"
            stroke="currentColor"
            strokeWidth="2.2"
            fill="currentColor"
            fillOpacity="0.1"
          />
          {/* Standard chevron > and _ */}
          <path
            d="M9 11L14 16L9 21"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17 21H23"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case "strictEqVsNotEq":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-text`}
        >
          <path
            d="M6 10H26M6 16H26M6 22H26"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Slash through the triple-equals */}
          <path
            d="M22 6L10 26"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-text`}
        >
          <path
            d="M6 10H26M6 16H26M6 22H26"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );

    case "tagVsBackslash":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-secondary`}
        >
          <path
            d="M10 10L4 16L10 22M22 10L28 16L22 22"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Backslash \ instead of forward slash / */}
          <path
            d="M13 8L19 24"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-secondary`}
        >
          <path
            d="M10 10L4 16L10 22M22 10L28 16L22 22"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Forward slash / */}
          <path
            d="M19 8L13 24"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case "semiVsColon":
      return isBug ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-text`}
        >
          <rect
            x="5"
            y="5"
            width="22"
            height="22"
            rx="5"
            stroke="currentColor"
            strokeWidth="2"
            fill="currentColor"
            fillOpacity="0.08"
          />
          {/* Colon : (two round dots, no tail) */}
          <circle cx="16" cy="11.5" r="2.2" fill="currentColor" />
          <circle cx="16" cy="20.5" r="2.2" fill="currentColor" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className={`${className} text-text`}
        >
          <rect
            x="5"
            y="5"
            width="22"
            height="22"
            rx="5"
            stroke="currentColor"
            strokeWidth="2"
            fill="currentColor"
            fillOpacity="0.08"
          />
          {/* Semicolon ; (top dot + curved tail) */}
          <circle cx="16" cy="11.5" r="2.2" fill="currentColor" />
          <circle cx="16" cy="19.5" r="2.2" fill="currentColor" />
          <path
            d="M17.6 20.5C17.4 23 15.8 24.5 13.8 25"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};
