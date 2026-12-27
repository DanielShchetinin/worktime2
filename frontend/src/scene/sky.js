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
// the same view under rain clouds: sky top, sky middle, horizon
const GREY = {
  night: ["2f303a", "35343a", "4b4848"],
  dusk: ["49627e", "58718f", "5a6175"],
  morning: ["d1d6e0", "d0d3db", "b8bdc4"],
  day: ["d1d6e0", "d0d3db", "b8bdc4"],
  sunset: ["566f8b", "667f9d", "6c7083"],
};
[LOOK, GREY].forEach((set) => Object.keys(set).forEach((k) => {
  set[k] = set[k].map((v) => (typeof v === "string" ? rgb(v) : v));
}));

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

// The photographs above belong to a winter day with sunrise at 6:38 and sunset at 16:42. In another season, or another city,
// the clock is stretched so that the sun of the scene rises and sets with the real one.
const RISE = 6.63;
const SET = 16.7;
export const skyHour = (hour, { rise, set } = {}) => {
  if (!(rise > 0 && set > rise && set < 24)) return hour;
  if (hour < rise) return (hour / rise) * RISE;
  if (hour < set) return RISE + ((hour - rise) / (set - rise)) * (SET - RISE);
  return SET + ((hour - set) / (24 - set)) * (24 - SET);
};

const CLEAR = { cloud: 0, rain: 0, snow: 0, fog: 0, storm: false, wind: 0 };

const withAir = (sky, air) => {
  const { a, b, t } = sky;
  const cover = air.cloud ** 1.5; // thin clouds leave the sky its colour
  const under = (i, c) => mix(c, mix(GREY[a][i], GREY[b][i], t), cover);
  // clouds are light enough under dark text; under white text they need some shade
  const lift = sky.dark ? sky.lift - 0.3 * cover * (1 - sky.night * 0.5) : sky.lift * (1 - 0.75 * cover);
  return { ...sky, air, lift, top: under(0, sky.top), mid: under(1, sky.mid), low: under(2, sky.low) };
};

// "auto" follows the clock; a fixed theme keeps the scene in the matching half of the day.
// `air` is the weather and the hours of sunrise and sunset, see airOf in lib/weather.js; without it the sky is clear.
export function skyFor(mode, hour = hourOf(), air = null) {
  let sky = lightAt(skyHour(hour, air || undefined));
  if (mode === "light" && sky.dark) sky = lightAt(12);
  if (mode === "dark" && !sky.dark) sky = lightAt(18);
  return withAir(sky, { ...CLEAR, ...air });
}
