import { finishMark, minToClock, readShift, shiftLine } from "./shift";

const DATE = "2026-12-27";
const settings = {
  hourly_rate: 50, daily_norm_hours: 8, ot1_hours: 2, ot1_rate: 125, ot2_rate: 150, special_ot_rate: 200, reminders_enabled: false,
  day_types: [
    { key: "work", name: "Рабочий день", kind: "work", rate: 100, bonus_pct: 0 },
    { key: "weekend", name: "Работа в выходной", kind: "work", rate: 150, bonus_pct: 0 },
    { key: "vacation", name: "Отпуск", kind: "paid", rate: 100 },
  ],
};
const at = (hm) => new Date(`${DATE}T${hm}:00`);
const mins = (hm) => hm.split(":").reduce((h, m) => h * 60 + Number(m), 0);

// Builds what the server would answer at `hm` for these segments.
const read = (hm, segments, extra = {}) => {
  const now = at(hm);
  const open = segments.some((s) => !s[1]);
  const worked = segments.reduce((sum, [a, b]) => sum + mins(b || hm) - mins(a), 0) - (extra.brk || 0);
  const norm = extra.norm || 8;
  const base = extra.type === "weekend" ? 150 : 100;
  const h = worked / 60;
  const calc = { worked_hours: h, norm_hours: norm, bonus_pct: 0, current_rate: h < norm ? base : h < norm + 2 ? 125 : 150, gross: extra.gross || 0, pay_by_rate: {} };
  const entry = { date: DATE, day_type: extra.type || "work", break_minutes: extra.brk || 0, segments: segments.map(([start, end, rate]) => ({ start, end, rate: rate || null })) };
  const data = { active: open ? { date: DATE } : null, today: { entry, calc, suggested_type: "work", expected_hours: 8, holiday: null } };
  return readShift({ data, settings: { ...settings, ...extra.settings }, date: DATE, now, fetchedAt: now.getTime() - (extra.age || 0) * 1000, finished: extra.finished });
};
const empty = (hm, info = {}, rest = {}) =>
  readShift({ data: { active: rest.active || null, today: { entry: null, calc: null, suggested_type: "work", expected_hours: 8, holiday: null, ...info } }, settings: { ...settings, ...rest.settings }, date: DATE, now: at(hm), fetchedAt: 0 });

test("waits for the data", () => {
  expect(readShift({ data: undefined, settings, date: DATE, now: at("10:00") }).kind).toBe("loading");
});

test("running shift: what is left, the end and the break", () => {
  const s = read("14:16", [["08:00", "12:30"], ["13:00", null]]);
  expect(s.kind).toBe("run");
  expect(Math.round(s.left)).toBe(134);
  expect(minToClock(s.end)).toBe("16:30");
  expect(Math.round(s.brk)).toBe(30);
  expect(s.rate).toBe(100);
});

test("time and money grow between two answers of the server", () => {
  const s = read("14:16", [["08:00", null]], { age: 60, gross: 313.33 });
  expect(s.worked).toBeCloseTo(377, 5);
  expect(s.pay).toBeCloseTo(313.33 + 50 / 60, 4);
});

test("overtime: 125% first, then the moment of 150%", () => {
  const s = read("18:05", [["08:00", "12:30"], ["13:00", null]]);
  expect(s.kind).toBe("over");
  expect(Math.round(s.extra)).toBe(95);
  expect(s.rate).toBe(125);
  expect(minToClock(s.next.at)).toBe("18:30");
  expect(s.next.rate).toBe(150);
  const later = read("19:00", [["08:00", "12:30"], ["13:00", null]]);
  expect(later.rate).toBe(150);
  expect(later.next).toBeNull();
});

test("weekend overtime has a single rate, so no next step", () => {
  const s = read("17:00", [["08:00", null]], { type: "weekend" });
  expect(s.rate).toBe(200);
  expect(s.next).toBeNull();
});

test("a pause is a break until it gets long, the mark or the norm ends the day", () => {
  expect(read("12:45", [["08:00", "12:30"]]).kind).toBe("pause");
  expect(read("16:00", [["08:00", "12:30"]]).kind).toBe("done");
  expect(read("18:10", [["08:00", "12:30"], ["13:00", "18:05"]]).kind).toBe("done");
  expect(read("12:45", [["08:00", "12:30"]], { finished: `${DATE}|1|12:30` }).kind).toBe("done");
  expect(read("12:45", [["08:00", "12:30"]], { finished: "2026-12-26|1|12:30" }).kind).toBe("pause");
});

test("the mark of a finished day does not survive a new start", () => {
  const mark = finishMark(DATE, [{ b: 750 }]);
  expect(read("13:10", [["08:00", "12:30"], ["12:50", "13:05"]], { finished: mark }).kind).toBe("pause");
});

test("the unpaid break moves the end of the shift", () => {
  const s = read("14:00", [["08:00", null]], { brk: 30 });
  expect(minToClock(s.end)).toBe("16:30");
  expect(Math.round(s.brk)).toBe(30);
});

test("hours with their own rate stay outside the norm", () => {
  const s = read("17:00", [["08:00", "10:00", 150], ["10:00", null]]);
  expect(s.kind).toBe("run");
  expect(Math.round(s.auto)).toBe(420);
  expect(Math.round(s.left)).toBe(60);
});

test("a segment that crosses midnight", () => {
  const s = read("23:59", [["20:00", "23:30"]]);
  expect(s.last.b - s.last.a).toBe(210);
  const over = readShift({
    data: { active: null, today: { entry: { day_type: "work", segments: [{ start: "22:00", end: "02:00" }] }, calc: { worked_hours: 4, norm_hours: 8 }, expected_hours: 8 } },
    settings, date: DATE, now: at("23:50"), fetchedAt: 0,
  });
  expect(over.last.b).toBe(26 * 60);
  expect(over.kind).toBe("done");
});

test("before the shift: the plan starts now or at the reminder time", () => {
  const s = empty("07:40");
  expect(s.kind).toBe("idle");
  expect(minToClock(s.end)).toBe("15:40");
  expect(s.planPay).toBe(400);
  expect(minToClock(empty("07:40", {}, { settings: { reminders_enabled: true, reminder_start_time: "08:30" } }).start)).toBe("08:30");
});

test("day off, leave and a shift forgotten on another day", () => {
  expect(empty("10:00", { expected_hours: 0, suggested_type: "weekend" }).kind).toBe("off");
  const leave = empty("10:00", { entry: { day_type: "vacation", segments: [] }, calc: { leave_hours: 8, gross: 400 } });
  expect(leave.kind).toBe("leave");
  expect(leave.pay).toBe(400);
  expect(empty("10:00", {}, { active: { date: "2026-12-24" } }).stray).toBe("2026-12-24");
});

test("the line: work, break, overtime, the rest", () => {
  const kinds = (s) => shiftLine(s).parts.map((p) => p.kind).join(" ");
  expect(kinds(read("14:16", [["08:00", "12:30"], ["13:00", null]]))).toBe("work gap work rest");
  expect(kinds(read("18:05", [["08:00", "12:30"], ["13:00", null]]))).toBe("work gap work over");
  expect(kinds(read("12:45", [["08:00", "12:30"]]))).toBe("work gap rest");
  expect(kinds(empty("07:40"))).toBe("rest");
  const ahead = shiftLine(read("09:16", [["08:00", "12:30"], ["09:10", null]]));
  expect(Math.max(...ahead.parts.map((p) => p.to), ahead.dot)).toBeLessThanOrEqual(100);
  const { parts } = shiftLine(read("18:05", [["08:00", "12:30"], ["13:00", null]]));
  expect(parts[0].from).toBe(0);
  expect(parts[parts.length - 1].to).toBeCloseTo(100, 5);
});
