import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useTheme } from "@/context/ThemeContext";
import { scene } from "./engine";

const SHARP = ["/", "/login"];

export const Scene = () => {
  const host = useRef(null);
  const { sky } = useTheme();
  const { pathname } = useLocation();
  const soft = !SHARP.includes(pathname);

  useEffect(() => scene.mount(host.current), []);
  useEffect(() => {
    scene.setSky(sky);
  }, [sky]);
  useEffect(() => {
    scene.setSoft(soft);
    if (pathname === "/login") scene.setPose({ horizon: window.innerWidth < 1024 ? 0.47 : 0.72 });
    else if (soft) scene.setPose(null);
  }, [soft, pathname]);

  return (
    <div className={`scene ${soft ? "is-soft" : ""}`} aria-hidden="true">
      <div ref={host} className="scene-host" />
      <div className="scene-veil" />
    </div>
  );
};
