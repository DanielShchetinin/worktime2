import { useLayoutEffect, useRef, useState } from "react";
import { scene } from "@/scene/engine";
import { minToClock } from "@/lib/shift";

const STEPS = 40;

// Where the sun stands on the shift: 0 at the start, 1 when the norm is done. After the norm the moon rises.
const progress = (s, sky) => {
  const night = sky.hour < 6 || sky.hour > 17.3;
  if (s.kind === "leave" || s.kind === "off" || s.kind === "loading") return { f: Math.min(0.95, Math.max(0.05, (sky.hour - 6) / 12)), moon: night, path: false };
  if (s.kind === "idle") return { f: 0.05, moon: night, path: true };
  const over = s.extra >= 0;
  if (over) return { f: s.next ? s.next.share : 0.5, moon: true, path: s.kind === "over" && !!s.next };
  return { f: Math.min(1, s.auto / s.norm), moon: night, path: s.kind !== "done" };
};

const label = (s) => {
  if (s.kind === "over") return s.next ? `${minToClock(s.next.at)} → ${s.next.rate}%` : null;
  return minToClock(s.end);
};

/** The arc of the shift over the photograph. `geo` comes from useSceneGeometry. */
export const SunPath = ({ shift, sky, geo }) => {
  const tag = useRef(null);
  const [tagWidth, setTagWidth] = useState(64);
  const { f, moon, path } = progress(shift, sky);
  const { left, width, hb, hy } = geo;

  const cx = left + width / 2;
  const base = hy + 7;
  const rx = Math.min(width * 0.385, 420);
  const ry = Math.max(34, Math.min(170, hy - hb - 22));
  const at = (t) => [cx - rx * Math.cos(Math.PI * t), base - ry * Math.sin(Math.PI * t)];
  const line = (a, b) => Array.from({ length: STEPS + 1 }, (_, i) => at(a + ((b - a) * i) / STEPS).map((v) => v.toFixed(1)).join(" ")).join("L");
  const gap = 17 / (Math.PI * rx * 0.8);
  const [x, y] = at(f);
  const [ex, ey] = at(1);
  const text = path ? label(shift) : null;

  useLayoutEffect(() => {
    if (geo.ready) scene.setPose({ x, y, hy, alpha: shift.kind === "idle" ? 0.9 : 1, moon });
  }, [geo.ready, x, y, hy, moon, shift.kind]);

  useLayoutEffect(() => {
    if (tag.current) setTagWidth(tag.current.offsetWidth);
  }, [text]);

  if (!geo.ready || !path) return null;
  return (
    <div className="sunpath" aria-hidden="true">
      <svg>
        {f > gap * 1.5 && <path d={`M${line(0, f - gap)}`} strokeWidth="1.8" opacity=".62" />}
        {f < 1 - gap * 1.5 && <path d={`M${line(f + gap, 1)}`} strokeWidth="2.2" strokeDasharray="0 6.5" opacity=".85" />}
        {f <= 0.9 && <circle cx={ex} cy={ey - 7} r="4.5" fill="currentColor" />}
      </svg>
      {text && (
        <span ref={tag} className="sunpath-tag num" style={{ transform: `translate(${Math.min(left + width - tagWidth - 14, ex - tagWidth / 2)}px, ${ey + 9}px)` }}>{text}</span>
      )}
    </div>
  );
};

/** Finds the free sky between the number and the card, and keeps the scene in step with scrolling. */
export const useSceneGeometry = ({ stage, hero, card }) => {
  const [geo, setGeo] = useState({ ready: false, left: 0, width: 390, hb: 230, hy: 380 });

  useLayoutEffect(() => {
    const measure = () => {
      if (!hero.current || !card.current) return;
      stage.current.style.setProperty("--card-h", `${card.current.offsetHeight}px`);
      const box = stage.current.getBoundingClientRect();
      const hb = hero.current.getBoundingClientRect().bottom + window.scrollY;
      const top = card.current.getBoundingClientRect().top + window.scrollY;
      const next = { ready: true, left: box.left, width: box.width, hb, hy: hb + (top - hb) * 0.54 };
      setGeo((g) => (Object.keys(next).every((k) => g[k] === next[k]) ? g : next));
    };
    const observer = new ResizeObserver(measure);
    [stage, hero, card].forEach((r) => r.current && observer.observe(r.current));
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stage, hero, card]);

  // Content that scrolls over the picture stays readable: the picture dims and stops moving.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const onScroll = () => {
      const p = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.42)));
      root.style.setProperty("--cover", p.toFixed(3));
      scene.setStill(p > 0.6);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      root.style.removeProperty("--cover");
      scene.setStill(false);
    };
  }, []);

  return geo;
};
