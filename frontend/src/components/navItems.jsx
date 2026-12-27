// One set of icons for the tab bar and the sidebar. `.fill` parts are tinted on the open section.
const icon = (children) => {
  const NavIcon = (props) => (
    <svg width="23" height="23" viewBox="0 0 23 23" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{children}</svg>
  );
  return NavIcon;
};

export const NAV = [
  { to: "/", label: "Главная", id: "dashboard", icon: icon(<><path className="fill" d="M4 10.2 10.3 4.7a2 2 0 0 1 2.6 0l6.3 5.5V17a2.7 2.7 0 0 1-2.7 2.7H6.7A2.7 2.7 0 0 1 4 17z" /><path d="M9.3 15.6h4.6" /></>) },
  { to: "/calendar", label: "Календарь", id: "calendar", icon: icon(<><rect className="fill" x="3.7" y="5" width="15.8" height="14.7" rx="3.6" /><path d="M8 3v3.6M15.2 3v3.6M4 10h15.2" /><circle cx="8.4" cy="14.4" r=".6" /></>) },
  { to: "/stats", label: "Статистика", id: "stats", icon: icon(<><rect className="fill" x="3.8" y="12" width="3.9" height="7.7" rx="1.7" /><rect className="fill" x="9.7" y="3.8" width="3.9" height="15.9" rx="1.7" /><rect className="fill" x="15.6" y="8.3" width="3.9" height="11.4" rx="1.7" /></>) },
  { to: "/settings", label: "Настройки", id: "settings", icon: icon(<><path d="M3.5 7.5h6.2M16 7.5h3.7M3.5 15.7h3.7M13.5 15.7h6.2" /><circle className="fill" cx="12.8" cy="7.5" r="2.8" /><circle className="fill" cx="10.3" cy="15.7" r="2.8" /></>) },
];

export const CHAT = {
  to: "/chat", label: "Ассистент", id: "chat",
  icon: icon(<><path className="fill" d="M10 3.6c.6 3.9 2.3 5.6 6.2 6.2-3.9.6-5.6 2.3-6.2 6.2-.6-3.9-2.3-5.6-6.2-6.2 3.9-.6 5.6-2.3 6.2-6.2z" /><path d="M17.2 14.6V19M15 16.8h4.4" /></>),
};

export const isActive = (pathname, to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
