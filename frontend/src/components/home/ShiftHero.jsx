import { useState } from "react";
import { Duration, Money } from "@/components/home/Figures";

const views = (s, cur) => {
  switch (s.kind) {
    case "loading": return [];
    case "leave": return [{ label: "Сегодня", text: s.type?.name }];
    case "off": return [{ label: "Сегодня", text: s.holiday?.day_off ? s.holiday.name : "Выходной" }];
    case "idle": return [{ label: "Сегодня по плану", node: <Duration min={s.norm} /> }];
    case "done": return [
      { label: "Заработано сегодня", node: <Money value={s.pay} digits={2} cur={cur} />, money: true },
      { label: "Отработано", node: <Duration min={s.worked} /> },
    ];
    default: {
      const first = {
        run: { label: "До конца смены", node: <Duration min={Math.ceil(s.left - 1e-4)} /> },
        pause: { label: "Перерыв идёт", node: <Duration min={s.pausedFor} /> },
        over: { label: "Сверх нормы", node: <Duration min={s.extra} /> },
      }[s.kind];
      return [first, { label: "Отработано", node: <Duration min={s.worked} /> }, { label: "Заработано", node: <Money value={s.pay} digits={2} cur={cur} />, money: true }];
    }
  }
};

// What makes today special: a holiday, an eve, a category other than an ordinary working day.
const note = (s) => {
  if (s.kind === "leave" || s.kind === "loading") return null;
  if (s.kind !== "off" && s.holiday) return s.holiday.name;
  if (s.kind !== "off" && s.type && s.type.key !== "work") return s.type.name;
  return null;
};

export const ShiftHero = ({ shift, cur, onView }) => {
  const [turn, setTurn] = useState(0);
  const list = views(shift, cur);
  const i = list.length ? turn % list.length : 0;
  const v = list[i];
  const extra = note(shift);
  if (!v) return <div className="hero"><span className="hero-label">&nbsp;</span><span className="hero-num">&nbsp;</span></div>;

  const body = (
    <>
      <span className="hero-label">{v.label}{extra && <span data-testid="timer-day-note"> · {extra}</span>}</span>
      {v.text ? <span className="hero-text">{v.text}</span> : <span className="hero-num num" data-testid={v.money ? "timer-live-pay" : "timer-display"}>{v.node}</span>}
    </>
  );
  if (list.length === 1) return <div className="hero">{body}</div>;
  return (
    <button
      type="button"
      className="hero"
      data-testid="hero-switch"
      onClick={() => {
        setTurn(i + 1);
        onView?.(!!list[(i + 1) % list.length].money);
      }}
    >
      {body}
      <span className="hero-dots" aria-hidden="true">{list.map((x, j) => <i key={x.label} className={j === i ? "on" : ""} />)}</span>
      <span className="sr-only">Показать другое число</span>
    </button>
  );
};
