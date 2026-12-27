// Today's shift as the home screen shows it. Times are minutes from midnight, durations are minutes.
export const clockToMin = (v) => {
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
};

export const minToClock = (m) => {
  const t = ((Math.floor(m + 1e-6) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

const LONG_BREAK = 180; // a longer pause means the day is over

/**
 * @param data      answer of GET /timer: { active, today }
 * @param settings  answer of GET /settings
 * @param date      today, YYYY-MM-DD
 * @param now       Date
 * @param fetchedAt when `data` was received, ms
 * @param finished  mark left by the "finish the day" button, see finishMark
 */
export function readShift({ data, settings, date, now, fetchedAt, finished }) {
  const info = data?.today;
  if (!info || !settings) return { kind: "loading" };

  const n = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  const { entry, calc } = info;
  const type = settings.day_types.find((t) => t.key === (entry?.day_type || info.suggested_type));
  const running = data.active?.date === date;
  const stray = data.active && !running ? data.active.date : null;

  const segs = (entry?.segments || []).map((s) => {
    const a = clockToMin(s.start);
    let b = s.end ? clockToMin(s.end) : n;
    if (b < a) b = s.end ? b + 1440 : a;
    return { a, b, open: !s.end, rate: s.rate || null };
  });
  const last = segs[segs.length - 1];

  const base = Number(type?.rate) || 100;
  const special = base > 100;
  const ot1 = Number(special ? settings.special_ot_rate : settings.ot1_rate);
  const ot2 = Number(special ? settings.special_ot_rate : settings.ot2_rate);
  const bonus = 1 + (Number(calc?.bonus_pct ?? type?.bonus_pct) || 0) / 100;
  const hourly = Number(settings.hourly_rate) || 0;
  const norm = (calc?.norm_hours || info.expected_hours || type?.norm_hours || settings.daily_norm_hours || 8) * 60;

  const common = { n, segs, last, running, stray, type, base, bonus, hourly, norm, holiday: info.holiday, date };

  if (!segs.length) {
    if (entry && type?.kind !== "work") return { ...common, kind: "leave", hours: calc?.leave_hours || 0, pay: calc?.gross || 0 };
    const kind = !entry && info.expected_hours === 0 ? "off" : "idle";
    const planned = settings.reminders_enabled && settings.reminder_start_time ? clockToMin(settings.reminder_start_time) : 0;
    const start = Math.max(n, planned);
    return { ...common, kind, start, end: start + norm, worked: 0, auto: 0, pay: 0, rate: base, planPay: (norm / 60) * hourly * (base / 100) * bonus, brk: 0 };
  }

  const since = running ? Math.max(0, now.getTime() - fetchedAt) / 60000 : 0;
  const worked = (calc?.worked_hours || 0) * 60 + since;
  const fixed = segs.reduce((sum, s) => sum + (s.rate ? s.b - s.a : 0), 0); // time with its own rate is outside the norm
  const auto = Math.max(0, worked - fixed);
  const unpaid = Number(entry.break_minutes) || 0;
  const rateNow = calc?.current_rate || base;
  const pay = (calc?.gross || 0) + (since / 60) * hourly * (rateNow / 100) * bonus;

  const start = segs[0].a;
  const until = running ? n : last.b;
  const on = segs.reduce((sum, s) => sum + (s.b - s.a), 0);
  const pausedFor = n - last.b;
  const over = auto >= norm;
  const done = !running && (over || finished === finishMark(date, segs) || pausedFor > LONG_BREAK || pausedFor < 0);
  const kind = running ? (over ? "over" : "run") : done ? "done" : "pause";
  const brk = (kind === "pause" ? n : until) - start - on + unpaid;

  const first = (Number(settings.ot1_hours) || 0) * 60;
  const extra = auto - norm;
  const rate = extra < 0 ? base : extra < first ? ot1 : ot2;
  const next = extra >= 0 && extra < first && ot2 !== ot1 ? { rate: ot2, at: n + first - extra, share: extra / first } : null;

  return {
    ...common, kind, start, worked, auto, pay, rate, next, unpaid, brk: Math.max(0, brk), pausedFor,
    left: norm - auto, extra, end: kind === "done" ? last.b : n + Math.max(0, norm - auto), byRate: calc?.pay_by_rate || {},
  };
}

// The server stores a pause and the end of a day the same way, so the difference is remembered on the device.
export const finishMark = (date, segs) => `${date}|${segs.length}|${minToClock(segs[segs.length - 1].b)}`;

/** Pieces of the shift line in percent: work, overtime, breaks, the rest. */
export function shiftLine(s) {
  if (s.kind === "idle" || s.kind === "off") return { parts: [{ kind: "rest", from: 0, to: 100 }], dot: null };
  const right = Math.max(s.kind === "over" || s.kind === "done" ? 0 : s.end, s.running || s.kind === "pause" ? s.n : s.last.b, ...s.segs.map((g) => g.b)); // a segment written by hand may end later than now
  const span = Math.max(1, right - s.start);
  const x = (m) => ((m - s.start) / span) * 100;
  const parts = [];
  let budget = s.norm + s.unpaid; // minutes still inside the norm
  s.segs.forEach((g, i) => {
    if (i) parts.push({ kind: "gap", from: x(s.segs[i - 1].b), to: x(g.a) });
    const inside = g.rate ? (g.rate > s.base ? 0 : g.b - g.a) : Math.min(g.b - g.a, Math.max(0, budget));
    if (!g.rate) budget -= g.b - g.a;
    if (inside > 0) parts.push({ kind: "work", from: x(g.a), to: x(g.a + inside) });
    if (g.b - g.a > inside) parts.push({ kind: "over", from: x(g.a + inside), to: x(g.b) });
  });
  if (s.kind === "done") return { parts, dot: null };
  if (s.kind === "pause") parts.push({ kind: "gap", from: x(s.last.b), to: x(s.n) });
  if (x(s.n) < 99) parts.push({ kind: "rest", from: x(s.n), to: 100 });
  return { parts, dot: x(s.n) };
}
