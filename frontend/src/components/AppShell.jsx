import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Clock, LogOut, Moon, Sun, SunMoon } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { useWeatherInScene } from "@/hooks/useWeather";
import { useAuth } from "@/context/AuthContext";
import { CHAT, NAV } from "@/components/navItems";
import { TabBar } from "@/components/TabBar";

const SIDE = [...NAV.slice(0, 3), CHAT, NAV[3]];

const Logo = () => (
  <div className="flex items-center gap-2.5">
    <div className="w-8 h-8 rounded-[10px] bg-acc grid place-items-center text-onacc"><Clock size={17} strokeWidth={2.4} /></div>
    <div className="text-[17px] font-semibold tracking-tight">Смена</div>
  </div>
);

export const MODES = {
  auto: { label: "По времени суток", icon: SunMoon },
  light: { label: "Всегда светлая", icon: Sun },
  dark: { label: "Всегда тёмная", icon: Moon },
};

export const ThemeToggle = ({ className = "" }) => {
  const { mode, toggle } = useTheme();
  const { label, icon: Icon } = MODES[mode];
  return (
    <button onClick={toggle} data-testid="theme-toggle-button" aria-label={`Тема: ${label}. Сменить`} title={`Тема: ${label}`}
      className={`w-10 h-10 shrink-0 rounded-full grid place-items-center bg-soft active:opacity-60 transition-opacity ${className}`}>
      <Icon size={18} />
    </button>
  );
};

const Sidebar = () => {
  const { user, logout } = useAuth();
  return (
    <aside className="sidebar pane hidden md:flex" data-testid="sidebar">
      <div className="px-2"><Logo /></div>
      <nav className="mt-7 flex flex-col gap-1" aria-label="Разделы">
        {SIDE.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === "/"} data-testid={`nav-${n.id}`}><n.icon width="21" height="21" /><span>{n.label}</span></NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-2">
        <div className="flex items-center justify-between gap-2 rounded-[18px] bg-soft p-2 pl-3.5">
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate" data-testid="sidebar-user-name">{user?.name}</div>
            <div className="text-xs txt-2 truncate">{user?.email}</div>
          </div>
          <ThemeToggle />
        </div>
        <button onClick={logout} data-testid="logout-button" className="w-full flex items-center gap-2 px-3.5 h-10 rounded-full text-sm txt-2 hover:text-bad transition-colors"><LogOut size={16} /> Выйти</button>
      </div>
    </aside>
  );
};

export default function AppShell() {
  const { pathname } = useLocation();
  const home = pathname === "/";
  useWeatherInScene();
  useEffect(() => {
    window.scrollTo(0, 0); // returns a promise in new browsers, so it must not be the result of the effect
  }, [pathname]);
  return (
    <div className="min-h-screen relative z-10">
      <Sidebar />
      <main className={home ? "page-home" : "page-inner"}>
        {home ? <Outlet /> : <div key={pathname} className="max-w-[1240px] mx-auto fade-up"><Outlet /></div>}
      </main>
      <div className="status-shade" aria-hidden="true" />
      <div className="tabbar-shade md:hidden" aria-hidden="true" />
      <TabBar />
    </div>
  );
}
