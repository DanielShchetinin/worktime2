import { lightAt, skyFor } from "./sky";

test("dark text by day, white text in the evening and at night", () => {
  expect([7, 9, 12, 15].map((h) => lightAt(h).dark)).toEqual([false, false, false, false]);
  expect([0, 5, 16.5, 18, 21, 23.99].map((h) => lightAt(h).dark)).toEqual([true, true, true, true, true, true]);
});

test("a fixed theme never shows the other half of the day", () => {
  for (let h = 0; h < 24; h += 0.25) {
    expect(skyFor("light", h).dark).toBe(false);
    expect(skyFor("dark", h).dark).toBe(true);
    expect(skyFor("auto", h)).toEqual(lightAt(h));
  }
});

test("the light changes without jumps", () => {
  for (let h = 0; h < 23.9; h += 1 / 60) {
    const a = lightAt(h);
    const b = lightAt(h + 1 / 60);
    a.top.forEach((v, i) => expect(Math.abs(v - b.top[i])).toBeLessThan(0.02));
  }
});
