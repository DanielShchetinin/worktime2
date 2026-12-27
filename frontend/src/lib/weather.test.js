import { airOf, CITIES, cityNear, degrees, findCities, kindOf, nextHours, readWeather, weatherUrl } from "./weather";

const T0 = new Date("2026-12-27T00:00:00").getTime() / 1000;
const answer = (code = 63) => ({
  current: { temperature_2m: 12.4, apparent_temperature: 9.8, weather_code: code, is_day: 1, wind_speed_10m: 6.2 },
  hourly: { time: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((h) => T0 + h * 3600), temperature_2m: Array(10).fill(11), weather_code: Array(10).fill(3), is_day: Array(10).fill(0) },
  daily: { sunrise: [T0 + 6.5 * 3600, 0], sunset: [T0 + 16.75 * 3600, 0] },
});

test("reads the answer of the service", () => {
  const w = readWeather(answer());
  expect(w).toMatchObject({ temp: 12.4, feels: 9.8, code: 63, day: true, wind: 6.2 });
  expect(nextHours(w, (T0 + 2.5 * 3600) * 1000).map((h) => (h.at / 1000 - T0) / 3600)).toEqual([3, 4, 5, 6, 7, 8]);
  expect(() => readWeather({ error: true })).toThrow();
});

test("the scene gets fresh weather, and only the sun when the weather is old", () => {
  const w = readWeather(answer());
  const now = Date.now();
  expect(airOf(w, now)).toMatchObject({ cloud: 1, rain: 0.72, storm: false, wind: 6.2, rise: 6.5, set: 16.75 });
  expect(airOf(w, now - 4 * 3600_000)).toEqual({ rise: 6.5, set: 16.75 });
  expect(airOf(undefined, now)).toBeNull();
});

test("every weather code has words, and an unknown one does not break the app", () => {
  [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 97, 99, 1234].forEach((code) => {
    const k = kindOf(code);
    expect(k.text).toBeTruthy();
    [k.cloud, k.rain, k.snow, k.fog].forEach((v) => expect(v >= 0 && v <= 1).toBe(true));
  });
  expect(kindOf(0).cloud).toBe(0);
  expect(kindOf(95).storm).toBe(true);
});

test("finds a city however it is written", () => {
  expect(findCities("").length).toBe(8);
  expect(findCities("тель авив")[0].name).toBe("Тель-Авив");
  expect(findCities("КФАР")[0].name).toBe("Кфар-Саба");
  expect(findCities("ришон")[0].name).toBe("Ришон-ле-Цион");
  expect(findCities("лондон")).toEqual([]);
  CITIES.forEach((c) => expect(c.lat > 29 && c.lat < 33.5 && c.lon > 34 && c.lon < 36 && c.name.length > 2).toBe(true));
});

test("the exact place of the phone is never kept", () => {
  expect(cityNear({ lat: 32.8156, lon: 34.9892 }).name).toBe("Хайфа");
  expect(cityNear({ lat: 48.85661, lon: 2.35222 })).toEqual({ name: "Моё место", lat: 48.9, lon: 2.4 });
  expect(weatherUrl({ lat: 32.81, lon: 35 })).toContain("latitude=32.81&longitude=35&");
});

test("degrees", () => {
  expect([12.4, -0.3, -3.6].map(degrees)).toEqual(["12°", "0°", "−4°"]);
});
