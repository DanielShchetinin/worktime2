import { useDeferredValue, useEffect, useState } from "react";
import { toast } from "sonner";
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudRainWind, CloudSnow, CloudSun, Loader2, LocateFixed, Moon, Search, Sun } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useCitySearch, useSaveCity, useWeather } from "@/hooks/useWeather";
import { apiError } from "@/lib/api";
import { cityNear, degrees, kindOf, nextHours } from "@/lib/weather";

const ICONS = { cloud: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, pour: CloudRainWind, snow: CloudSnow, storm: CloudLightning };

export const WeatherIcon = ({ code, day, ...props }) => {
  const { icon } = kindOf(code);
  const Icon = icon === "clear" ? (day ? Sun : Moon) : icon === "partly" ? (day ? CloudSun : CloudMoon) : ICONS[icon];
  return <Icon aria-hidden="true" {...props} />;
};

const clock = (ms) => new Date(ms).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", hour12: false });

const Now = ({ w, onChange, onRemove }) => {
  const kind = kindOf(w.code);
  return (
    <div data-testid="weather-now">
      <div className="flex items-center justify-between gap-4">
        <div className="num text-[64px] leading-none font-medium tracking-[-0.05em]">{degrees(w.temp)}</div>
        <WeatherIcon code={w.code} day={w.day} size={52} strokeWidth={1.5} />
      </div>
      <p className="mt-3 text-base font-semibold">{kind.text}</p>
      <p className="mt-0.5 text-sm txt-2">Ощущается как {degrees(w.feels)}, ветер {Math.round(w.wind)} м/с</p>
      <p className="mt-0.5 text-sm txt-2">Рассвет в {clock(w.rise)}, закат в {clock(w.set)}</p>
      <ul className="mt-5 pt-4 border-t hair grid grid-cols-6 text-center" aria-label="Ближайшие часы">
        {nextHours(w, Date.now()).map((h) => (
          <li key={h.at} className="flex flex-col items-center gap-1.5">
            <span className="num text-xs txt-2">{clock(h.at)}</span>
            <WeatherIcon code={h.code} day={h.day} size={20} strokeWidth={1.8} />
            <span className="sr-only">{kindOf(h.code).text}</span>
            <span className="num text-sm font-semibold">{degrees(h.temp)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex gap-2">
        <button onClick={onRemove} className="h-11 px-4 rounded-full text-sm font-semibold txt-2 hover:bg-soft" data-testid="weather-remove-button">Убрать погоду</button>
        <button onClick={onChange} className="flex-1 h-11 px-4 rounded-full text-sm font-semibold bg-soft border hair" data-testid="weather-change-button">Сменить город</button>
      </div>
    </div>
  );
};

const CityPicker = ({ onPick, busy }) => {
  const [text, setText] = useState("");
  const { list, searching } = useCitySearch(useDeferredValue(text));
  const [locating, setLocating] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) {
      toast.error("Этот браузер не умеет определять место. Выберите город из списка.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        onPick(cityNear({ lat: coords.latitude, lon: coords.longitude }));
      },
      () => {
        setLocating(false);
        toast.error("Не получилось определить место. Выберите город из списка.");
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  };

  return (
    <div data-testid="weather-city-picker">
      <button onClick={locate} disabled={locating || busy} className="w-full h-12 rounded-full bg-acc text-onacc font-semibold flex items-center justify-center gap-2 active:scale-[.98] transition-transform disabled:opacity-60" data-testid="weather-locate-button">
        {locating ? <Loader2 size={18} className="animate-spin" /> : <LocateFixed size={18} />} Определить мой город
      </button>
      <label className="block mt-4 text-sm font-medium txt-2" htmlFor="weather-city">Или найдите в списке</label>
      <div className="relative mt-2">
        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 txt-2 pointer-events-none" aria-hidden="true" />
        <input id="weather-city" className="field !pl-10" value={text} onChange={(e) => setText(e.target.value)} placeholder="Например, Хайфа" autoComplete="off" enterKeyHint="search" data-testid="weather-city-input" />
      </div>
      <ul className="mt-2 max-h-[264px] overflow-y-auto -mx-2">
        {list.map((c) => (
          <li key={`${c.name}${c.lat}${c.lon}`}>
            <button onClick={() => onPick(c)} disabled={busy} className="w-full min-h-11 px-4 py-2 rounded-2xl text-left hover:bg-soft disabled:opacity-60" data-testid="weather-city-option">
              <span className="block font-medium">{c.name}</span>
              {c.where && <span className="block text-xs txt-2">{c.where}</span>}
            </button>
          </li>
        ))}
        {!list.length && <li className="px-4 py-3 text-sm txt-2" role="status">{searching ? "Ищу…" : "Такого города не нашёл. Проверьте название или попробуйте по-английски."}</li>}
      </ul>
    </div>
  );
};

export const WeatherDialog = ({ open, onOpenChange }) => {
  const { city, weather, failed, retry } = useWeather();
  const saveCity = useSaveCity();
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) setPicking(false);
  }, [open]);

  const save = async (next) => {
    setBusy(true);
    try {
      await saveCity(next && { name: next.name, lat: next.lat, lon: next.lon });
      setPicking(false);
      if (!next) onOpenChange(false);
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  const choose = !city || picking;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass !rounded-[20px] max-w-md w-[calc(100vw-1.5rem)] max-h-[90vh] overflow-y-auto p-6 border-0" data-testid="weather-dialog">
        <div className="pr-8">
          <DialogTitle className="font-display text-2xl font-semibold">{choose ? "Ваш город" : city.name}</DialogTitle>
          <DialogDescription className={choose ? "txt-2 mt-1" : "sr-only"}>{choose ? "Погода за окном появится на главной и в самом фоне" : "Погода сейчас и на ближайшие часы"}</DialogDescription>
        </div>
        {choose && <CityPicker onPick={save} busy={busy} />}
        {!choose && weather && <Now w={weather} onChange={() => setPicking(true)} onRemove={() => save(null)} />}
        {!choose && !weather && (
          <div>
            <p className="text-sm txt-2" role="status">{failed ? "Сервис погоды не ответил. Проверьте интернет." : "Узнаю погоду…"}</p>
            <div className="mt-5 flex gap-2">
              <button onClick={() => setPicking(true)} className="flex-1 h-11 px-4 rounded-full text-sm font-semibold bg-soft border hair">Сменить город</button>
              {failed && <button onClick={() => retry()} className="flex-1 h-11 px-4 rounded-full text-sm font-semibold bg-acc text-onacc" data-testid="weather-retry-button">Повторить</button>}
            </div>
          </div>
        )}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="text-xs txt-2 underline underline-offset-2 justify-self-start">Данные о погоде: Open-Meteo.com</a>
      </DialogContent>
    </Dialog>
  );
};
