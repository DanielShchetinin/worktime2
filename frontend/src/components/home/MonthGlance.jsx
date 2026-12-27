import { Link } from "react-router-dom";
import { useHolidays } from "@/hooks/useData";
import { dateShort, dayMonth, HOLIDAY_KIND, MONTHS, money, spell, todayISO } from "@/lib/format";
import { Money } from "@/components/home/Figures";

const hoursOf = (d) => d.calc?.worked_hours || d.calc?.leave_hours || 0;

// The month as the server counted it, with today's running shift added on top.
const live = (stats, shift) => {
  const day = (stats?.days || []).find((d) => d.date === shift.date);
  const dPay = shift.worked === undefined ? 0 : (shift.pay || 0) - (day?.calc?.gross || 0);
  const dHours = shift.worked === undefined ? 0 : shift.worked / 60 - (day?.calc?.worked_hours || 0);
  return { gross: (stats?.totals.gross || 0) + Math.max(0, dPay), hours: (stats?.totals.worked_hours || 0) + Math.max(0, dHours), today: hoursOf(day || {}) + Math.max(0, dHours) };
};

export const MonthCard = ({ stats, shift, cur }) => {
  if (!stats) return <section className="pane month-card is-loading" aria-busy="true" />;
  const now = live(stats, shift);
  const today = todayISO();
  const bars = stats.days.map((d) => ({ date: d.date, h: d.date === today ? now.today : hoursOf(d), today: d.date === today }));
  const max = Math.max(8, ...bars.map((b) => b.h));
  const goal = stats.goals.income;
  return (
    <section className="pane month-card" data-testid="month-card">
      <h2>{MONTHS[Number(stats.month.slice(5)) - 1]}</h2>
      <div className="big num" data-testid="kpi-gross"><Money value={now.gross} cur={cur} /></div>
      <p data-testid="kpi-net">{goal ? `из ${money(goal, cur)}, ` : ""}на руки примерно {money(stats.tax.net, cur)}</p>
      <div className="month-bars" aria-hidden="true">
        {bars.map((b) => <i key={b.date} className={b.today ? "now" : b.h ? "" : "off"} style={{ height: `${b.h ? Math.max(8, (b.h / max) * 100) : 6}%` }} />)}
      </div>
    </section>
  );
};

const NextHolidays = () => {
  const today = todayISO();
  const year = new Date().getFullYear();
  const { data: a } = useHolidays(year);
  const { data: b } = useHolidays(year + 1);
  if (!a || !b) return null;
  const list = [...a, ...b].filter((h) => h.date >= today && h.kind !== "optional").slice(0, 4);
  return (
    <section className="pane holidays-card" data-testid="upcoming-holidays-card">
      <h2>Ближайшие праздники</h2>
      {list.map((h) => (
        <div key={h.date} className="holiday-row">
          <span><strong>{h.name}</strong><small>{h.day_off ? "выходной" : h.norm_hours ? `короткий день, ${h.norm_hours}\u00a0ч` : h.kind === "eve" ? "короткий день" : HOLIDAY_KIND[h.kind]}</small></span>
          <time className="num" dateTime={h.date}>{h.date.slice(0, 4) === today.slice(0, 4) ? dayMonth(h.date) : `${dateShort(h.date)} ${h.date.slice(0, 4)}`}</time>
        </div>
      ))}
      {!list.length && <p>В календаре пока пусто</p>}
    </section>
  );
};

export const MonthTiles = ({ stats, shift }) => {
  if (!stats) return null;
  const now = live(stats, shift);
  const t = stats.totals;
  const over = Object.entries(t.breakdown).filter(([r]) => Number(r) > 100).map(([r, h]) => `${r}%: ${spell(h * 60)}`);
  return (
    <div className="tiles">
      <Link to="/stats" className="pane tile" data-testid="kpi-worked">
        <h2>Отработано</h2>
        <div className="mid num">{spell(now.hours * 60)}</div>
        <p>норма к сегодня {spell(t.expected_to_date * 60)}</p>
      </Link>
      <Link to="/stats" className="pane tile" data-testid="kpi-overtime">
        <h2>Сверхурочно</h2>
        <div className="mid num">{t.overtime_hours ? spell(t.overtime_hours * 60) : "нет"}</div>
        <p>{over.length ? over.join(", ") : "в этом месяце по норме"}</p>
      </Link>
      <NextHolidays />
    </div>
  );
};
