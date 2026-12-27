// The light of the day. One view is photographed in five lights; the hour decides which two are blended.
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// sky top, sky middle, horizon, colour of the sun or moon glow, night (0..1), dark text theme (0 or 1)
const LOOK = {
  night: ["0d1521", "1d2534", "3b373f", "8fa0d8", 1, 1],
  dusk: ["1b3e68", "3e6291", "7e6273", "c9969a", 0.85, 1],
  morning: ["8ea6c4", "bac9da", "efdac6", "ffe2b8", 0, 0],
  day: ["6b9acb", "8db4de", "c3d1df", "fff3dc", 0, 0],
  sunset: ["505d7d", "99696f", "fc9a54", "ffa552", 0.22, 1],
};
Object.keys(LOOK).forEach((k) => {
  LOOK[k] = LOOK[k].map((v) => (typeof v === "string" ? rgb(v) : v));
});

const KEYS = [
  [0, "night"], [5, "night"], [6, "dusk"], [6.85, "morning"], [8.7, "morning"], [10.2, "day"], [14.8, "day"],
  [16.2, "sunset"], [16.75, "sunset"], [17.35, "dusk"], [18.25, "dusk"], [19.3, "night"], [24.1, "night"],
];

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(",")})`;

export const hourOf = (d = new Date()) => d.getHours() + d.getMinutes() / 60;

export function lightAt(hour) {
  let i = 0;
  while (KEYS[i + 1][0] <= hour) i++;
  const [p, a] = KEYS[i];
  const [n, b] = KEYS[i + 1];
  let t = (hour - p) / (n - p);
  t = t * t * (3 - 2 * t);
  const x = LOOK[a];
  const y = LOOK[b];
  const num = (j) => x[j] + (y[j] - x[j]) * t;
  const dark = num(5) > 0.5;
  return {
    hour, a, b, t, dark,
    top: mix(x[0], y[0], t), mid: mix(x[1], y[1], t), low: mix(x[2], y[2], t), glow: mix(x[3], y[3], t),
    night: num(4),
    // a lighter sky under dark text, a deeper sky under white text
    lift: dark ? -(1 - num(5)) * 0.8 : 0.24 + num(5) * 0.7,
  };
}

// "auto" follows the clock; a fixed theme keeps the scene in the matching half of the day.
export function skyFor(mode, hour = hourOf()) {
  const sky = lightAt(hour);
  if (mode === "light" && sky.dark) return lightAt(12);
  if (mode === "dark" && !sky.dark) return lightAt(18);
  return sky;
}
