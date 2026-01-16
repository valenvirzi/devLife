import { Link } from "@tanstack/react-router";
import {
  BriefcaseBusiness,
  FastForward,
  GraduationCap,
  House,
  ShoppingCart,
} from "lucide-react";

const NavBar = () => {
  return (
    <nav className="fixed right-0 bottom-0 left-0 bg-white p-2">
      <ul className="flex items-center justify-between text-sm">
        <li>
          <Link className="flex flex-col items-center" to="/">
            <House size={24} />
            <span>Home</span>
          </Link>
        </li>
        <li>
          <Link className="flex flex-col items-center" to="/">
            <BriefcaseBusiness size={24} />
            <span>Job</span>
          </Link>
        </li>
        <button
          className="flex items-center justify-center rounded-full bg-indigo-500 p-1"
          type="button"
        >
          <FastForward size={32} className="relative left-[1px]" />
        </button>
        <li>
          <Link className="flex flex-col items-center" to="/">
            <GraduationCap size={24} />
            <span>Courses</span>
          </Link>
        </li>
        <li>
          <Link className="flex flex-col items-center" to="/">
            <ShoppingCart size={24} />
            <span>Shop</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
};
export default NavBar;
