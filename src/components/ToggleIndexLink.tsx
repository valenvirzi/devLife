import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface ToggleIndexLinkProps {
  pathTo: string;
  children: ReactNode;
  className?: string;
}

const ToggleIndexLink = ({
  pathTo,
  children,
  className,
}: ToggleIndexLinkProps) => {
  const location = useLocation();
  const isActive = location.pathname === pathTo;
  const destination = isActive ? "/" : pathTo;

  const style = isActive ? { color: "var(--color-primary)" } : {};

  return (
    <Link to={destination} className={className} style={style}>
      {children}
    </Link>
  );
};

export default ToggleIndexLink;
