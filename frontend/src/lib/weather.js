// The weather of the chosen city. Pure functions: no React and no network.
import { hourOf } from "../scene/sky";

const CITY_LIST = `
Тель-Авив 32.08 34.78|Иерусалим 31.77 35.22|Хайфа 32.81 35.00|Беэр-Шева 31.25 34.79|Ашдод 31.79 34.65|Нетания 32.33 34.86|Ришон-ле-Цион 31.97 34.79|Петах-Тиква 32.09 34.89
Эйлат 29.56 34.95|Ашкелон 31.67 34.57|Бней-Брак 32.08 34.83|Холон 32.01 34.78|Рамат-Ган 32.08 34.81|Гиватаим 32.07 34.81|Реховот 31.89 34.81|Бат-Ям 32.02 34.75
Кфар-Саба 32.17 34.91|Раанана 32.18 34.87|Герцлия 32.17 34.83|Ход-ха-Шарон 32.16 34.89|Рош-ха-Аин 32.10 34.95|Хадера 32.44 34.90|Модиин 31.90 35.01|Лод 31.95 34.89|Рамла 31.93 34.86
Нес-Циона 31.93 34.80|Бейт-Шемеш 31.73 34.99|Маале-Адумим 31.78 35.31|Кирьят-Гат 31.61 34.76|Сдерот 31.52 34.60|Нетивот 31.42 34.59|Димона 31.07 35.03|Арад 31.26 35.21
Кирьят-Ата 32.81 35.11|Акко 32.93 35.08|Нагария 33.01 35.10|Кармиэль 32.91 35.30|Афула 32.61 35.29|Назарет 32.70 35.30|Йокнеам 32.65 35.09|Тверия 32.79 35.53|Цфат 32.96 35.50|Кирьят-Шмона 33.21 35.57`;

export const CITIES = CITY_LIST.trim().split(/[|\n]/).map((row) => {
  const [name, lat, lon] = row.split(" ");
  return { name, lat: Number(lat), lon: Number(lon) };
});

const plain = (s) => s.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я\u0590-\u05ff]/g, "");

export const findCities = (text) => {
  const q = plain(text);
  if (!q) return CITIES.slice(0, 8);
  const at = (c) => plain(c.name).indexOf(q);
  return CITIES.filter((c) => at(c) >= 0).sort((a, b) => at(a) - at(b)).slice(0, 6);
};

export const kmBetween = (a, b) => {
  const rad = Math.PI / 180;
  const x = (b.lon - a.lon) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  return Math.hypot(x, (b.lat - a.lat) * rad) * 6371;
};

// The phone's exact place stays on the phone: it becomes the nearest known city, or a point rounded to about ten kilometres.
export const cityNear = (place) => {
  const near = CITIES.map((c) => [kmBetween(place, c), c]).sort((a, b) => a[0] - b[0])[0];
  if (near[0] <= 15) return near[1];
  return { name: "Моё место", lat: Math.round(place.lat * 10) / 10, lon: Math.round(place.lon * 10) / 10 };
};

// WMO weather codes: words, icon, then cloud, rain, snow, fog (0..1) and thunder for the scene
const KINDS = [
  [[0], "Ясно", "clear", 0],
  [[1], "Почти ясно", "partly", 0.25],
  [[2], "Переменная облачность", "partly", 0.55],
  [[3], "Пасмурно", "cloud", 0.94],
  [[45, 48], "Туман", "fog", 0.8, 0, 0, 1],
  [[51, 56], "Морось", "drizzle", 0.9, 0.25],
  [[53, 55, 57], "Морось", "drizzle", 0.95, 0.4],
  [[61, 66, 80], "Небольшой дождь", "rain", 0.95, 0.5],
  [[63, 81], "Дождь", "rain", 1, 0.72],
  [[65, 67, 82], "Ливень", "pour", 1, 1],
  [[71, 77, 85], "Небольшой снег", "snow", 0.95, 0, 0.45],
  [[73], "Снег", "snow", 1, 0, 0.7],
  [[75, 86], "Сильный снег", "snow", 1, 0, 1],
  [[95, 96, 97, 99], "Гроза", "storm", 1, 0.85, 0, 0, true],
];

export const kindOf = (code) => {
  const [, text, icon, cloud, rain = 0, snow = 0, fog = 0, storm = false] = KINDS.find(([codes]) => codes.includes(code)) || KINDS[2];
  return { text, icon, cloud, rain, snow, fog, storm };
};

export const weatherUrl = ({ lat, lon }) =>
  `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
    latitude: lat, longitude: lon, timezone: "auto", timeformat: "unixtime", wind_speed_unit: "ms", forecast_days: 2,
    current: "temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m",
    hourly: "temperature_2m,weather_code,is_day",
    daily: "sunrise,sunset",
  })}`;

// Keeps the part of the answer the app shows. Times are milliseconds.
export const readWeather = ({ current, hourly, daily }) => {
  if (!Number.isFinite(current?.temperature_2m) || !Number.isFinite(current?.weather_code)) throw new Error("Нет данных о погоде");
  return {
    temp: current.temperature_2m, feels: current.apparent_temperature, code: current.weather_code, day: !!current.is_day, wind: current.wind_speed_10m,
    rise: daily.sunrise[0] * 1000, set: daily.sunset[0] * 1000,
    hours: hourly.time.map((t, i) => ({ at: t * 1000, temp: hourly.temperature_2m[i], code: hourly.weather_code[i], day: !!hourly.is_day[i] })),
  };
};

export const nextHours = (w, now, count = 6) => w.hours.filter((h) => h.at > now).slice(0, count);

const FRESH = 3 * 3600_000;
export const isFresh = (at, now = Date.now()) => now - at < FRESH;

// What the scene needs: the state of the sky while it is fresh, and the hours of sunrise and sunset, which stay useful for longer.
export const airOf = (w, at, now = Date.now()) => {
  if (!w) return null;
  const { cloud, rain, snow, fog, storm } = kindOf(w.code);
  const rise = hourOf(new Date(w.rise));
  const set = hourOf(new Date(w.set));
  return { ...(isFresh(at, now) ? { cloud, rain, snow, fog, storm, wind: w.wind || 0 } : null), ...(set - rise > 4 && set - rise < 20 ? { rise, set } : null) };
};

export const degrees = (t) => `${Math.round(t) < 0 ? "−" : ""}${Math.abs(Math.round(t))}°`;

const KEY = "smena_weather";
const same = (a, b) => !!a && !!b && a.lat === b.lat && a.lon === b.lon;

export const loadWeather = (city) => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved?.w && (!city || same(saved.city, city)) ? saved : null;
  } catch {
    return null;
  }
};
export const saveWeather = (city, w) => localStorage.setItem(KEY, JSON.stringify({ city, w, at: Date.now() }));
export const dropWeather = () => localStorage.removeItem(KEY);
