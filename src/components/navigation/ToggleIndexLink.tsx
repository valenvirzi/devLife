import { useNavigate, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface ToggleIndexLinkProps {
  pathTo: string;
  children: ReactNode;
  className?: string;
  /** Called on every click. Return true to suppress the default navigation. */
  onTap?: () => boolean | void;
}

const ToggleIndexLink = ({
  pathTo,
  children,
  className,
  onTap,
}: ToggleIndexLinkProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const isActive = location.pathname === pathTo;

  const handleClick = () => {
    if (onTap?.() === true) return;
    if (isActive) {
      window.history.back();
    } else {
      navigate({ to: pathTo });
    }
  };

  const style = isActive ? { color: "var(--color-accent)" } : {};

  return (
    <button
      onClick={handleClick}
      className={`cursor-pointer ${className}`}
      style={style}
      type="button"
    >
      {children}
    </button>
  );
};

export default ToggleIndexLink;
