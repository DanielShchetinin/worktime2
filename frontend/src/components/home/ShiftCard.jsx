import { forwardRef } from "react";
import { Pause, Play } from "lucide-react";
import { minToClock, shiftLine } from "@/lib/shift";
import { dayMonth, nowHM, spell } from "@/lib/format";
import { Money } from "@/components/home/Figures";

const ShiftLine = ({ shift }) => {
  const { parts, dot } = shiftLine(shift);
  return (
    <div className="shift-line" aria-hidden="true">
      {parts.map((p, i) => {
        const pad = p.kind === "gap" ? 1 : 0;
        const width = p.to - p.from - pad * 2;
        return width > 0 ? <b key={i} className={p.kind} style={{ left: `${p.from + pad}%`, width: `${width}%` }} /> : null;
      })}
      {dot !== null && <u style={{ left: `${Math.min(Math.max(dot, 3), 97)}%` }} />}
    </div>
  );
};

const facts = (s, cur, showsMoney) => {
  if (s.kind === "idle" || s.kind === "off") {
    return [
      ["За день", <Money key="m" value={s.planPay} cur={cur} />],
      ["Ставка", s.base !== 100 ? `${s.base}%` : <Money key="r" value={s.hourly} digits={Number.isInteger(s.hourly) ? 0 : 2} cur={cur} />],
      ["Норма", spell(s.norm).replace(" 00\u00a0мин", "")],
    ];
  }
  if (s.kind === "leave") {
    return [["Засчитано", s.hours ? spell(s.hours * 60).replace(" 00\u00a0мин", "") : "нет"], ["К оплате", <Money key="m" value={s.pay} digits={2} cur={cur} />]];
  }
  const rest = ["Перерыв", s.brk >= 1 ? spell(s.brk) : "нет"];
  if (s.kind === "done") {
    const [first, ...others] = Object.entries(s.byRate).sort((a, b) => a[0] - b[0]);
    if (!first) return [["Отработано", spell(s.worked)], rest];
    const more = others.reduce((sum, [, v]) => sum + v, 0);
    const rates = others.map(([k]) => k);
    const second = others.length ? [rates.length > 1 ? `${rates[0]}–${rates[rates.length - 1]}%` : `${rates[0]}%`, <Money key="o" value={more} cur={cur} />] : ["Сверхурочно", "нет"];
    return [[`По ${first[0]}%`, <Money key="b" value={first[1]} cur={cur} />], second, rest];
  }
  return [
    showsMoney ? ["Отработано", spell(s.worked)] : ["Заработано", <Money key="m" value={s.pay} digits={2} cur={cur} />],
    ["Ставка", `${s.rate}%`],
    rest,
  ];
};

const reminder = (s, settings) => {
  if (!settings?.reminders_enabled) return null;
  if (s.running && nowHM() >= settings.reminder_end_time) return { id: "timer-end-reminder", text: `Рабочий день закончился в ${settings.reminder_end_time}. Не забудьте завершить смену.` };
  if (s.kind === "idle" && nowHM() >= settings.reminder_start_time) return { id: "timer-start-reminder", text: `Пора начинать: по плану смена с ${settings.reminder_start_time}.` };
  return null;
};

export const ShiftCard = forwardRef(({ shift: s, settings, busy, showsMoney, onStart, onPause, onFinish, onEdit }, ref) => {
  const cur = settings?.currency;
  const hint = reminder(s, settings);
  if (s.kind === "loading") return <section ref={ref} className="pane shift-card is-loading" aria-busy="true" />;

  const go = (text) => (
    <button key="go" className="main" onClick={onStart} disabled={busy} data-testid="start-work-button"><Play size={16} fill="currentColor" strokeWidth={0} />{text}</button>
  );
  const end = (text, main) => <button key="end" className={main ? "main" : ""} onClick={onFinish} disabled={busy} data-testid="finish-work-button">{text}</button>;
  const actions = {
    idle: [go("Начать день")],
    off: [go("Начать день")],
    leave: [go("Начать день"), <button key="edit" onClick={() => onEdit(s.date)}>Изменить</button>].reverse(),
    run: [<button key="pause" onClick={onPause} disabled={busy} data-testid="pause-work-button"><Pause size={16} fill="currentColor" strokeWidth={0} />Пауза</button>, end("Завершить день", true)],
    pause: [end("Завершить"), go("Продолжить")],
    done: [<button key="more" onClick={onStart} disabled={busy} data-testid="start-work-button"><Play size={16} fill="currentColor" strokeWidth={0} />Продолжить</button>, <button key="edit" className="main" onClick={() => onEdit(s.date)}>Изменить запись</button>],
  };

  // A shift left open on another day blocks the timer, so closing it comes first.
  const closeStray = s.stray && <button className="main" onClick={() => onEdit(s.stray)} data-testid="stray-shift">Закрыть смену от {dayMonth(s.stray)}</button>;

  return (
    <section ref={ref} className="pane shift-card" data-testid="timer-card">
      {s.kind !== "leave" && (
        <>
          <div className="shift-route num"><span>{minToClock(s.start)}</span><span>{minToClock(s.kind === "over" ? s.n : s.end)}</span></div>
          <ShiftLine shift={s} />
        </>
      )}
      <dl className="shift-facts num">
        {facts(s, cur, showsMoney).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="shift-actions">{closeStray || actions[s.kind === "over" ? "run" : s.kind]}</div>
      {hint && <p className="shift-hint" data-testid={hint.id}>{hint.text}</p>}
      {s.stray && <p className="shift-hint">Она ещё идёт. Укажите, когда закончили, и можно начинать новый день.</p>}
    </section>
  );
});
ShiftCard.displayName = "ShiftCard";
