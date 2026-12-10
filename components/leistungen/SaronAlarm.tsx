"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { BellRing } from "lucide-react";
import { SectionLabel } from "@/components/ui/SectionLabel";

// SARON-Alarm wie auf hypocasa.ch (von HypoCasa entwickelt). Dazu ein Handy:
// Der Zins für 10 Jahre fest sinkt, kreuzt die eigene Grenze und es kommt eine
// Push-Mitteilung. Wie im echten Portal steht im Push nur, dass es Neues gibt.

const START = 1.62;
const END = 1.47;
const LIMIT = 1.5;
const DRAW_MS = 4200;
const HOLD_MS = 4200;

// Kurve im SVG (Breite 240, Höhe 120): oben teurer, unten günstiger
const yOf = (r: number) => 18 + ((START + 0.02 - r) / 0.22) * 96;
const POINTS = [1.62, 1.61, 1.59, 1.6, 1.57, 1.55, 1.56, 1.53, 1.51, 1.49, 1.47].map((r, i) => [i * 24, yOf(r)] as const);
const PATH = POINTS.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y.toFixed(1)}`).join(" ");
const LIMIT_Y = yOf(LIMIT);

function Phone() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [cycle, setCycle] = useState(0);
  const [alarm, setAlarm] = useState(false);
  const rate = useMotionValue(START);
  const rateText = useTransform(rate, (v) => `${v.toFixed(2)} %`);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmalige Abfrage nach dem Laden
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!inView || reduced) return;
    rate.set(START);
    const controls = animate(rate, END, { duration: DRAW_MS / 1000, ease: "easeInOut" });
    const crossAt = DRAW_MS * 0.82;
    const t1 = setTimeout(() => setAlarm(true), crossAt);
    const t2 = setTimeout(() => {
      setAlarm(false);
      setCycle((c) => c + 1);
    }, DRAW_MS + HOLD_MS);
    return () => {
      controls.stop();
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [inView, cycle, rate, reduced]);

  const showAlarm = reduced || alarm;

  return (
    <div ref={ref} className="relative mx-auto w-[270px] sm:w-[300px]">
      {/* Gehäuse */}
      <div className="relative rounded-[46px] bg-[#16181b] p-[10px] shadow-[0_40px_80px_-30px_rgba(15,23,42,0.55)]">
        <div className="relative aspect-[9/19] overflow-hidden rounded-[36px] bg-gradient-to-b from-[#2b3340] via-[#3b4656] to-[#5b4f4a]">
          {/* Notch */}
          <div className="absolute left-1/2 top-2.5 z-20 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />

          {/* Sperrbildschirm */}
          <div className="absolute inset-x-0 top-14 text-center text-white">
            <div className="text-sm font-medium opacity-80">Dienstag, 8. Dezember</div>
            <div className="mt-1 font-display text-6xl font-semibold tracking-tight">9:41</div>
          </div>

          {/* Push-Mitteilung */}
          <AnimatePresence>
            {showAlarm && (
              <motion.div
                key={`push-${cycle}`}
                initial={reduced ? false : { y: -90, opacity: 0, scale: 0.96 }}
                animate={reduced ? { opacity: 1 } : { y: 0, opacity: 1, scale: 1, x: [0, -5, 5, -4, 4, -2, 0] }}
                exit={{ y: -60, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 22, x: { duration: 0.5, delay: 0.25 } }}
                className="absolute inset-x-3 top-40 z-10 rounded-[20px] bg-white/85 p-3 shadow-lg backdrop-blur-xl"
              >
                <div className="flex items-start gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-amber text-white">
                    <BellRing className="h-4.5 w-4.5" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-semibold uppercase tracking-wide">HypoCasa</span>
                      <span>jetzt</span>
                    </div>
                    <div className="text-[13px] font-semibold leading-snug text-slate-900">SARON-Alarm: Ihre Zinsgrenze ist erreicht</div>
                    <div className="text-[12px] leading-snug text-slate-600">Jetzt im Portal ansehen und entscheiden, ob Sie wechseln.</div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Zins-Karte (Widget) */}
          <div className="absolute inset-x-3 bottom-16 rounded-[22px] bg-white/90 p-3.5 backdrop-blur">
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Fest 10 Jahre</span>
              <motion.span className={`font-display text-xl font-semibold tabular-nums ${showAlarm ? "text-emerald-600" : "text-slate-900"}`}>
                {reduced ? `${END.toFixed(2)} %` : rateText}
              </motion.span>
            </div>
            <svg viewBox="0 0 240 120" className="mt-1 h-24 w-full overflow-visible">
              <line x1="0" x2="240" y1={LIMIT_Y} y2={LIMIT_Y} stroke="var(--color-amber)" strokeWidth="1.5" strokeDasharray="5 5" />
              <text x="2" y={LIMIT_Y - 5} fontSize="10" fill="var(--color-amber)" fontWeight="600">
                Ihre Grenze 1.50 %
              </text>
              <motion.path
                key={`line-${cycle}`}
                d={PATH}
                fill="none"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: reduced ? 1 : 0 }}
                animate={{ pathLength: inView || reduced ? 1 : 0 }}
                transition={{ duration: reduced ? 0 : DRAW_MS / 1000, ease: "easeInOut" }}
              />
            </svg>
          </div>

          {/* Home-Balken */}
          <div className="absolute bottom-2 left-1/2 h-1 w-28 -translate-x-1/2 rounded-full bg-white/70" />
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  "Zinsgrenze wählen, zum Beispiel 10 Jahre fest unter 1.50 %",
  "HypoCasa überwacht den Markt, Sie müssen nichts tun",
  "Meldung per E-Mail und Push aufs Handy, kostenlos",
];

export function SaronAlarm() {
  const [email, setEmail] = useState("");
  const [grenze, setGrenze] = useState("1.50");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function subscribe(e: FormEvent) {
    e.preventDefault();
    if (!consent) return;
    setState("sending");
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "contact",
        name: email.split("@")[0],
        email,
        source: "saron-alarm",
        anliegen: "finanzieren",
        wantsFinancing: true,
        hypocasaConsent: true,
        message: `SARON-Alarm einrichten\nZinsgrenze: 10 Jahre fest unter ${grenze} %`,
      }),
    }).catch(() => null);
    setState(res?.ok ? "done" : "error");
  }

  return (
    <section id="saron" className="scroll-mt-24 overflow-hidden py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-[1.1fr_1fr] lg:px-10">
        <div>
          <SectionLabel>Von HypoCasa entwickelt</SectionLabel>
          <h2 className="mt-6 font-display text-3xl text-ivory lg:text-5xl">
            SARON-Alarm. <em>Wir sagen Ihnen, wann.</em>
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ivory-dim">
            Sie legen Ihre Zinsgrenze fest, das System beobachtet die Festhypotheken. Ist Ihre Grenze erreicht, kommt die Meldung. Sie entscheiden, ob Sie
            wechseln.
          </p>
          <ol className="mt-8 grid gap-3">
            {STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-2 font-semibold text-amber">{i + 1}</span>
                <span className="text-ivory">{s}</span>
              </li>
            ))}
          </ol>

          <form onSubmit={subscribe} className="mt-8 rounded-2xl border border-line bg-white p-5">
            {state === "done" ? (
              <p className="font-semibold text-ivory">Danke! HypoCasa richtet Ihren SARON-Alarm ein und meldet sich bei Ihnen.</p>
            ) : (
              <>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-ivory-dim">
                    10 Jahre fest unter
                    <select value={grenze} onChange={(e) => setGrenze(e.target.value)} className="bg-transparent font-semibold text-ivory outline-none">
                      {["1.30", "1.40", "1.50", "1.60", "1.70", "1.80"].map((g) => (
                        <option key={g} value={g}>
                          {g} %
                        </option>
                      ))}
                    </select>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Ihre E-Mail"
                    className="min-w-0 flex-1 rounded-xl border border-line px-4 py-3 text-sm text-ivory outline-none focus:border-amber"
                  />
                  <button
                    type="submit"
                    disabled={state === "sending" || !consent}
                    className="shrink-0 rounded-xl bg-amber px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Alarm einrichten
                  </button>
                </div>
                <label className="mt-3 flex items-start gap-2.5 text-xs leading-relaxed text-ivory-dim">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-amber" />
                  Ich bin einverstanden, dass meine E-Mail für den SARON-Alarm an unseren Partner HypoCasa weitergegeben wird.
                </label>
                {state === "error" && <p className="mt-2 text-xs text-red-700">Hat nicht geklappt. Bitte später nochmals versuchen.</p>}
              </>
            )}
          </form>
        </div>

        <Phone />
      </div>
    </section>
  );
}
