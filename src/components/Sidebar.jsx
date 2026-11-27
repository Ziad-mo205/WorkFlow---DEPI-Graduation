import { NavLink, useLocation } from "react-router-dom";
import {
  HiOutlineHome,
  HiOutlineFolder,
  HiOutlineCheck,
  HiOutlineCalendar,
  HiOutlineMegaphone,
} from "react-icons/hi2";
import { FaUserCircle } from "react-icons/fa";
import logo from "../assets/Logo.jpeg";
import { currentUser as user } from "../data/currentUser";

const links = [
  {
    label: "Dashboard",
    icon: HiOutlineHome,
    to: {
      Admin: "/admin-dashboard",
      Manager: "/manager-dashboard",
      Employee: "/employee-dashboard",
    },
  },
  { label: "Projects", icon: HiOutlineFolder, to: "/projects" },
  { label: "Tasks", icon: HiOutlineCheck, to: "/tasks" },
  { label: "Leave Requests", icon: HiOutlineCalendar, to: "/leave-requests" },
  { label: "Announcements", icon: HiOutlineMegaphone, to: "/announcements" },
];

const getPath = (to) =>
  typeof to === "string" ? to : (to[user.role] ?? "/manager-dashboard");

function Sidebar({ isOpen, onClose }) {
  const { pathname } = useLocation();

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-x-0 bottom-0 top-16 z-30 lg:hidden"
        />
      )}

      <aside
        className={`fixed bottom-0 left-0 top-16 z-40 flex w-56 shrink-0 flex-col bg-base-100 transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0 lg:shadow-none ${
          isOpen ? "translate-x-0 shadow-xl" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2 px-6 pb-2 pt-6 lg:hidden">
          <img
            src={logo}
            alt="WorkFlow logo"
            className="h-8 w-auto rounded-md"
          />
          <span className="text-xl font-bold">
            <span className="text-base-content">Work</span>
            <span className="text-brand-fg-fg">Flow</span>
          </span>
        </div>

        <nav className="flex flex-col gap-1 px-3 pb-4 pt-2 lg:py-4">
          {links.map(({ label, icon: Icon, to }) => {
            const isBoardPage =
              label === "Tasks" && pathname.startsWith("/kanban");

            return (
              <NavLink
                key={label}
                to={getPath(to)}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive || isBoardPage
                      ? "bg-brand-soft text-nav-active"
                      : "text-nav-idle hover:bg-gray-100"
                  }`
                }
              >
                <Icon className="text-lg" />
                <span>{label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto px-3 pb-3">
          <div className="border-t border-gray-200 pt-3">
            <NavLink
              to="/profile"
              onClick={onClose}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-gray-100"
            >
              <FaUserCircle className="shrink-0 text-3xl text-gray-400" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight text-gray-900">
                  {user.name}
                </p>
                <p className="text-[11px] font-bold leading-tight text-emerald-600 dark:text-emerald-400">
                  {user.role}
                </p>
              </div>
            </NavLink>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
