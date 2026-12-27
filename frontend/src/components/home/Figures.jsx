import { pad } from "@/lib/format";

// The large figures: the number is full size, its unit is small and grey.
export const Duration = ({ min }) => {
  const t = Math.max(0, Math.floor((min || 0) + 1e-6));
  return t >= 60
    ? <>{Math.floor(t / 60)}<small>ч</small>{pad(t % 60)}<small>м</small></>
    : <>{t}<small>мин</small></>;
};

export const Money = ({ value, digits = 0, cur = "₪" }) => (
  <>{(value || 0).toLocaleString("ru-RU", { minimumFractionDigits: digits, maximumFractionDigits: digits })}<small>{cur}</small></>
);
