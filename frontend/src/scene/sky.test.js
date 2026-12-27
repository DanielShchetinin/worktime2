import { lightAt, skyFor, skyHour } from "./sky";

test("dark text by day, white text in the evening and at night", () => {
  expect([7, 9, 12, 15].map((h) => lightAt(h).dark)).toEqual([false, false, false, false]);
  expect([0, 5, 16.5, 18, 21, 23.99].map((h) => lightAt(h).dark)).toEqual([true, true, true, true, true, true]);
});

test("a fixed theme never shows the other half of the day", () => {
  for (let h = 0; h < 24; h += 0.25) {
    expect(skyFor("light", h).dark).toBe(false);
    expect(skyFor("dark", h).dark).toBe(true);
    expect(skyFor("auto", h)).toMatchObject({ dark: lightAt(h).dark, top: lightAt(h).top, lift: lightAt(h).lift });
  }
});

test("the light changes without jumps", () => {
  for (let h = 0; h < 23.9; h += 1 / 60) {
    const a = lightAt(h);
    const b = lightAt(h + 1 / 60);
    a.top.forEach((v, i) => expect(Math.abs(v - b.top[i])).toBeLessThan(0.02));
  }
});

test("the light follows the real sunrise and sunset", () => {
  const summer = { rise: 5.6, set: 19.8 };
  expect(skyFor("auto", 18, summer).dark).toBe(false);
  expect(skyFor("auto", 19.8, summer).dark).toBe(true);
  expect(skyFor("auto", 18).dark).toBe(true);
  for (let h = 0; h < 23.9; h += 0.1) expect(skyHour(h + 0.1, summer)).toBeGreaterThan(skyHour(h, summer));
  expect(skyHour(23.99, summer)).toBeLessThan(24);
  expect(skyHour(12, { rise: NaN, set: 3 })).toBe(12);
});

test("clouds make the sky grey but never change the theme", () => {
  const air = { cloud: 1, rain: 1 };
  for (let h = 0; h < 24; h += 0.5) expect(skyFor("auto", h, air).dark).toBe(skyFor("auto", h).dark);
  const [r, , b] = skyFor("auto", 12, air).top;
  expect(b - r).toBeLessThan(0.08);
  expect(skyFor("auto", 12, null).air.cloud).toBe(0);
});
