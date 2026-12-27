import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { css, hourOf, skyFor } from "@/scene/sky";

const ThemeCtx = createContext(null);
const KEY = "smena_light";
const MODES = ["auto", "light", "dark"];

const minute = () => Math.floor(Date.now() / 60000);

// mode: "auto" follows the time of day, "light" and "dark" hold one half of it.
// theme: what is shown right now, "light" or "dark".
export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    const saved = localStorage.getItem(KEY);
    return MODES.includes(saved) ? saved : "auto";
  });
  const [now, setNow] = useState(minute);

  useEffect(() => {
    const tick = () => setNow(minute());
    const i = setInterval(tick, 15000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(i);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const sky = useMemo(() => skyFor(mode, hourOf(new Date(now * 60000))), [mode, now]);
  const theme = sky.dark ? "dark" : "light";

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", sky.dark);
    root.style.setProperty("--sky-top", css(sky.top));
    root.style.setProperty("--sky-mid", css(sky.mid));
    root.style.setProperty("--sky-low", css(sky.low));
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", css(sky.top));
  }, [sky]);

  const choose = useCallback((m) => {
    localStorage.setItem(KEY, m);
    setMode(m);
  }, []);
  const toggle = useCallback(() => choose(MODES[(MODES.indexOf(mode) + 1) % MODES.length]), [choose, mode]);

  const value = useMemo(() => ({ mode, setMode: choose, toggle, theme, sky }), [mode, choose, toggle, theme, sky]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
