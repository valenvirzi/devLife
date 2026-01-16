import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import {
  BriefcaseBusiness,
  FastForward,
  GraduationCap,
  House,
  ShoppingCart,
} from "lucide-react";
import { useTranslation } from "react-i18next";

const ACTIVE_COLOR = "oklch(58.5% 0.233 277.117)";

const NAV_ITEMS = [
  { to: "/", label: "home", icon: House },
  { to: "/job", label: "job", icon: BriefcaseBusiness },
  {
    to: "/courses",
    label: "courses",
    icon: GraduationCap,
    wrapperClass: "ml-auto", // makes room for the central button
  },
  { to: "/shop", label: "shop", icon: ShoppingCart },
];

const NavItem = ({
  to,
  label,
  icon: Icon,
  wrapperClass = "",
}: {
  to: string;
  label: string;
  icon: LucideIcon;
  wrapperClass?: string;
}) => {
  const { t } = useTranslation();
  return (
    <li className={wrapperClass}>
      <Link
        to={to}
        activeProps={{ style: { color: ACTIVE_COLOR } }}
        className="flex min-w-[7ch] flex-col items-center transition-colors"
      >
        <Icon size={24} />
        <span>{t(`navigation.${label}`)}</span>
      </Link>
    </li>
  );
};

const NavBar = () => {
  return (
    <nav className="fixed right-0 bottom-0 left-0 border-t border-slate-700 bg-slate-900 p-3 text-slate-400">
      <ul className="relative flex items-center gap-1 text-sm">
        {NAV_ITEMS.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
        <button
          className="absolute bottom-6 left-1/2 flex -translate-x-1/2 cursor-pointer items-center justify-center rounded-full bg-indigo-700 p-3 text-white shadow-lg shadow-indigo-900/50 transition-all hover:bg-indigo-600 active:scale-95"
          type="button"
        >
          <FastForward size={36} className="relative left-[1px]" />
        </button>
      </ul>
    </nav>
  );
};

export default NavBar;
