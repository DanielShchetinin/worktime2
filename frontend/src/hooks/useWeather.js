import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useSettings } from "@/hooks/useData";
import { useTheme } from "@/context/ThemeContext";
import { airOf, dropWeather, findCities, isFresh, kmBetween, loadWeather, readWeather, saveWeather, weatherUrl } from "@/lib/weather";

const PAUSE = 10 * 60_000;

// Not through `api`: the weather service must not get the user's token.
const ask = async (url, signal) => {
  const r = await fetch(url, { signal, credentials: "omit", referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
};

export const useWeather = ({ live = false } = {}) => {
  const { data: settings } = useSettings();
  const city = settings?.city || null;
  const saved = useMemo(() => (city ? loadWeather(city) : null), [city]);
  const q = useQuery({
    queryKey: ["weather", city?.lat, city?.lon],
    enabled: !!city,
    queryFn: async ({ signal }) => {
      const w = readWeather(await ask(weatherUrl(city), signal));
      saveWeather(city, w);
      return w;
    },
    initialData: saved?.w,
    initialDataUpdatedAt: saved?.at,
    staleTime: PAUSE,
    refetchInterval: live ? PAUSE : false,
    refetchOnWindowFocus: true,
    retry: 1,
  });
  const data = city ? q.data : undefined;
  return {
    known: !!settings, city, at: q.dataUpdatedAt, last: data,
    weather: data && isFresh(q.dataUpdatedAt) ? data : null, // old weather is not shown as today's
    failed: q.isError, retry: q.refetch,
  };
};

/** Lets the scene and the light follow the weather while the user is signed in. */
export const useWeatherInScene = () => {
  const { known, city, last, at, weather } = useWeather({ live: true });
  const fresh = !!weather;
  const { setAir } = useTheme();
  useEffect(() => {
    if (!known) return;
    if (!city) dropWeather();
    setAir(airOf(last, at));
  }, [known, city, last, at, fresh, setAir]);
  useEffect(() => () => setAir(null), [setAir]);
};

export const useSaveCity = () => {
  const qc = useQueryClient();
  return async (city) => {
    const { data } = await api.put("/settings", { city });
    qc.setQueryData(["settings"], data);
  };
};

export const useCitySearch = (text) => {
  const q = text.trim();
  const local = useMemo(() => findCities(q), [q]);
  const { data, isFetching } = useQuery({
    queryKey: ["city-search", q.toLowerCase()],
    enabled: q.length > 1,
    staleTime: Infinity,
    retry: 1,
    queryFn: async ({ signal }) => {
      const url = `https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name: q, count: 6, language: "ru" })}`;
      return ((await ask(url, signal)).results || []).map((r) => ({
        name: r.name, lat: Math.round(r.latitude * 100) / 100, lon: Math.round(r.longitude * 100) / 100,
        where: [r.admin1 !== r.name && r.admin1, r.country].filter(Boolean).join(", "),
      }));
    },
  });
  const list = [...local];
  (q ? data || [] : []).forEach((c) => {
    if (!list.some((x) => kmBetween(x, c) < 8 || (x.name === c.name && x.where === c.where))) list.push(c);
  });
  return { list: list.slice(0, 8), searching: isFetching };
};
