
import { NavLink } from "react-router-dom";

const navigationItems = [
  { name: "Dashboard", path: "/dashboard" },
  { name: "Datasets", path: "/datasets" },
  { name: "Rules", path: "/rules" },
  { name: "History", path: "/history" },
  { name: "Templates", path: "/templates" },
  { name: "Reports", path: "/reports" },
];

function Sidebar() {
  return (
    <aside className="w-36 shrink-0 border-r border-[#cbd5e1] bg-[#e8eff5] sm:w-48">

      <nav className="py-2">

        {navigationItems.map((item) => (

          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `block px-4 py-3 text-sm text-[#243b4b] ${
                isActive
                  ? "bg-[#dce6ee] font-bold"
                  : "hover:bg-[#dce6ee]"
              }`
            }
          >
            {item.name}
          </NavLink>

        ))}

      </nav>

    </aside>
  );
}

export default Sidebar;
