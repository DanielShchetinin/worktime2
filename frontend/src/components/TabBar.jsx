import { NavLink, useLocation } from "react-router-dom";
import { CHAT, NAV, isActive } from "@/components/navItems";

const tap = () => navigator.vibrate?.(8);

/** Phone navigation: a glass capsule where only the open section shows its name, and the assistant next to it. */
export const TabBar = () => {
  const { pathname } = useLocation();
  const open = NAV.findIndex((n) => isActive(pathname, n.to));
  return (
    <div className="tabbar md:hidden">
      <nav className={`pane ${open < 0 ? "is-elsewhere" : ""}`} style={{ "--i": Math.max(open, 0) }} aria-label="Разделы" data-testid="mobile-tabbar">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === "/"} onClick={tap} aria-label={n.label} data-testid={`tab-${n.id}`}><n.icon /><span>{n.label}</span></NavLink>
        ))}
      </nav>
      <NavLink to={CHAT.to} onClick={tap} className="orb" aria-label={CHAT.label} data-testid="tab-chat"><CHAT.icon width="25" height="25" /></NavLink>
    </div>
  );
};
