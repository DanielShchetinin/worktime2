import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, apiError } from "@/lib/api";
import { useRefreshAll, useSettings, useTimer } from "@/hooks/useData";
import { hrs, money2, nowHM, todayISO } from "@/lib/format";
import { clockToMin, finishMark, readShift } from "@/lib/shift";

const MARK = "smena_finished";

export function useShift() {
  const date = todayISO();
  const timer = useTimer(date);
  const { data: settings } = useSettings();
  const refresh = useRefreshAll();
  const [now, setNow] = useState(() => new Date());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const i = setInterval(() => !document.hidden && setNow(new Date()), 1000);
    return () => clearInterval(i);
  }, []);

  const shift = readShift({
    data: timer.data, settings, date, now, fetchedAt: timer.dataUpdatedAt, finished: localStorage.getItem(MARK),
  });

  const act = async (url, body, after) => {
    setBusy(true);
    try {
      const { data } = await api.post(url, body);
      after?.(data);
      await refresh();
      setNow(new Date());
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  const start = () => {
    const again = shift.segs.length > 0;
    localStorage.removeItem(MARK);
    return act("/timer/start", { date, time: nowHM() }, () => toast.success(again ? "Смена продолжена" : "Рабочий день начат"));
  };
  const pause = () => act("/timer/stop", { time: nowHM() }, () => toast.success("Пауза"));
  const finish = () => {
    const summary = `День завершён · ${hrs(shift.worked / 60)} · ${money2(shift.pay, settings?.currency)}`;
    const close = (segs) => {
      if (segs.length) localStorage.setItem(MARK, finishMark(date, segs));
      toast.success(summary);
    };
    if (shift.running) return act("/timer/stop", { time: nowHM() }, (d) => close((d.entry?.segments || []).map((s) => ({ b: clockToMin(s.end) }))));
    close(shift.segs); // from a pause there is nothing to send, only the mark to leave
    setNow(new Date());
    return undefined;
  };

  return { shift, settings, busy, start, pause, finish, loadError: timer.isError && !timer.data, retry: timer.refetch };
}
