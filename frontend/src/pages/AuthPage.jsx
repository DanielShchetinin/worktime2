import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Clock, Sparkles, PartyPopper, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiError } from "@/lib/api";
import { ThemeToggle } from "@/components/AppShell";

const FEATURES = [
  { icon: Clock, text: "Старт дня одной кнопкой" },
  { icon: Wallet, text: "125 / 150 / 200% и налоги Израиля" },
  { icon: PartyPopper, text: "Праздники, отпуска, короткие дни" },
  { icon: Sparkles, text: "ИИ настроит всё по вашим словам" },
];

const Hero = () => (
  <div className="lg:self-start lg:pt-[12vh]">
    <h1 className="text-[44px] sm:text-6xl xl:text-7xl font-semibold tracking-[-0.045em] leading-[1.02]">Каждая минута на своём месте</h1>
    <ul className="hidden lg:grid gap-3 mt-9">
      {FEATURES.map((f) => (
        <li key={f.text} className="flex items-center gap-3 text-[17px] font-medium"><f.icon size={20} strokeWidth={1.8} />{f.text}</li>
      ))}
    </ul>
  </div>
);

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      if (mode === "login") await login(f.email, f.password);
      else await register(f.name, f.email, f.password);
    } catch (ex) {
      setErr(apiError(ex));
    } finally {
      setBusy(false);
    }
  };

  const demo = async () => {
    setBusy(true);
    try { await login("demo@smena.app", "demo12345"); } catch (ex) { setErr(apiError(ex)); } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen relative z-10" data-testid="auth-page">
      <div className="absolute top-[max(env(safe-area-inset-top),16px)] right-5 z-20"><ThemeToggle className="pane" /></div>
      <div className="min-h-[100svh] max-w-6xl mx-auto px-4 sm:px-8 flex flex-col justify-between gap-16 lg:grid lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14 pt-20 pb-6 lg:py-10">
        <Hero />
        <div className="w-full max-w-md mx-auto lg:ml-auto">
          <div className="pane rounded-[30px] p-6 sm:p-9">
            <div className="text-[22px] font-semibold tracking-tight">Смена</div>
            <div className="text-sm txt-2 mt-0.5">Учёт рабочего времени и заработка</div>
            <div className="flex p-1 rounded-full bg-soft border hair mt-5 relative">
              {[["login", "Вход"], ["register", "Регистрация"]].map(([k, l]) => (
                <button key={k} type="button" onClick={() => { setMode(k); setErr(""); }} className="relative flex-1 h-10 rounded-full text-sm font-semibold" data-testid={`auth-tab-${k}`}>
                  {mode === k && <motion.span layoutId="auth-pill" className="absolute inset-0 rounded-full bg-acc" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span className={`relative ${mode === k ? "text-onacc" : "txt-2"}`}>{l}</span>
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="mt-6 space-y-3">
              <AnimatePresence initial={false}>
                {mode === "register" && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <input className="field !h-12" placeholder="Имя" value={f.name} onChange={set("name")} data-testid="auth-name-input" />
                  </motion.div>
                )}
              </AnimatePresence>
              <input className="field !h-12" type="email" placeholder="Email" required value={f.email} onChange={set("email")} data-testid="auth-email-input" />
              <input className="field !h-12" type="password" placeholder="Пароль (мин. 6 символов)" required minLength={6} value={f.password} onChange={set("password")} data-testid="auth-password-input" />
              {err && <div className="text-sm text-bad font-medium" data-testid="auth-error">{err}</div>}
              <button type="submit" disabled={busy} className="w-full h-12 rounded-full bg-acc text-onacc font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60" data-testid="auth-submit-button">
                {mode === "login" ? "Войти" : "Создать аккаунт"} <ArrowRight size={17} />
              </button>
            </form>
            <button onClick={demo} disabled={busy} className="w-full mt-3 h-11 rounded-full bg-soft border hair text-sm font-semibold hover:border-acc transition-colors" data-testid="auth-demo-button">Посмотреть демо с данными</button>
          </div>
        </div>
      </div>
    </div>
  );
}
