import { useRef, useState } from "react";
import { PencilLine } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useMonthStats } from "@/hooks/useData";
import { useShift } from "@/hooks/useShift";
import { dayMonth, monthKey, todayISO } from "@/lib/format";
import { EntryDialog } from "@/components/EntryDialog";
import { MonthCard, MonthTiles } from "@/components/home/MonthGlance";
import { ShiftCard } from "@/components/home/ShiftCard";
import { ShiftHero } from "@/components/home/ShiftHero";
import { WeatherDialog } from "@/components/WeatherDialog";
import { DateAndWeather } from "@/components/home/DateAndWeather";
import { SunPath, useSceneGeometry } from "@/components/home/SunPath";

const STATUS = {
  loading: ["Загрузка", "idle"], idle: ["Не начата", "idle"], off: ["Выходной", "idle"], leave: ["День отмечен", "ok"],
  run: ["Идёт смена", "ok"], pause: ["Пауза", "warn"], over: ["Сверхурочно", "warn"], done: ["Завершена", "ok"],
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер";
};

export default function Dashboard() {
  const { user } = useAuth();
  const { sky } = useTheme();
  const { shift, settings, busy, start, pause, finish, loadError, retry } = useShift();
  const { data: stats } = useMonthStats(monthKey());
  const [editing, setEditing] = useState(null);
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [moneyIn, setMoneyIn] = useState(null); // state of the shift in which the big number shows money
  const stage = useRef(null);
  const hero = useRef(null);
  const card = useRef(null);
  const geo = useSceneGeometry({ stage, hero, card });
  const cur = settings?.currency;
  const [status, tone] = STATUS[shift.kind];
  const today = todayISO();

  return (
    <div className="home" data-testid="dashboard-page">
      <SunPath shift={shift} sky={sky} geo={geo} />
      <div className="home-stage" ref={stage}>
        <div className="home-first">
          <div className="home-top">
            <DateAndWeather hello={`${greeting()}${user?.name ? `, ${user.name}` : ""}`} date={dayMonth(today)} onOpen={() => setWeatherOpen(true)} />
            <span className={`pane home-status is-${tone}`} data-testid="timer-status"><i />{status}</span>
            <button className="pane round-button" onClick={() => setEditing(today)} aria-label="Изменить запись вручную" data-testid="manual-entry-button"><PencilLine size={19} strokeWidth={1.9} /></button>
          </div>
          <div ref={hero}><ShiftHero shift={shift} cur={cur} onView={(isMoney) => setMoneyIn(isMoney ? shift.kind : null)} key={shift.kind} /></div>
        </div>
        {loadError
          ? <section ref={card} className="pane shift-card"><p className="shift-hint !mt-0">Не получилось загрузить смену. Проверьте интернет.</p><div className="shift-actions"><button className="main" onClick={() => retry()}>Повторить</button></div></section>
          : <ShiftCard ref={card} shift={shift} settings={settings} busy={busy} showsMoney={moneyIn === shift.kind} onStart={start} onPause={pause} onFinish={finish} onEdit={setEditing} />}
        <MonthCard stats={stats} shift={shift} cur={cur} />
      </div>
      <MonthTiles stats={stats} shift={shift} />
      <WeatherDialog open={weatherOpen} onOpenChange={setWeatherOpen} />
      <EntryDialog date={editing || today} open={!!editing} onOpenChange={(o) => !o && setEditing(null)} />
    </div>
  );
}
