"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";

// Mitteilungen aufs Handy ein- und ausschalten. Auf dem iPhone geht Push nur,
// wenn das Portal über «Zum Home-Bildschirm» als App hinzugefügt wurde.

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type State = "laden" | "aus" | "an" | "blockiert" | "iphone" | "nicht";

export function PushToggle() {
  const [state, setState] = useState<State>("laden");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    let next: State | null = null;
    if (!PUBLIC_KEY) next = "nicht";
    else if (!("serviceWorker" in navigator) || !("PushManager" in window)) next = ios && !standalone ? "iphone" : "nicht";
    else if (Notification.permission === "denied") next = "blockiert";
    if (next) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Fähigkeiten des Geräts sind erst im Browser bekannt
      setState(next);
      return;
    }
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => setState(sub ? "an" : "aus"))
      .catch(() => setState("nicht"));
  }, []);

  async function einschalten() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setState(perm === "denied" ? "blockiert" : "aus");
        return;
      }
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(PUBLIC_KEY) });
      const res = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub.toJSON()) });
      setState(res.ok ? "an" : "aus");
    } catch {
      setState("aus");
    } finally {
      setBusy(false);
    }
  }

  async function ausschalten() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState("aus");
    } finally {
      setBusy(false);
    }
  }

  if (state === "laden" || state === "nicht") return null;

  return (
    <div className="flex items-center gap-3.5 rounded-[18px] border border-line bg-white px-4 py-3.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-2 text-amber">
        {state === "an" ? <Bell className="h-[18px] w-[18px]" strokeWidth={1.6} /> : <BellOff className="h-[18px] w-[18px]" strokeWidth={1.6} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ivory">Mitteilungen aufs Handy</span>
        <span className="block text-[13px] text-ivory-dim">
          {state === "an"
            ? "Eingeschaltet. Wir melden uns, wenn es Neues gibt."
            : state === "blockiert"
              ? "Im Browser blockiert. Bitte in den Einstellungen erlauben."
              : state === "iphone"
                ? "Auf dem iPhone zuerst über «Teilen» → «Zum Home-Bildschirm» hinzufügen."
                : "Kurze Meldung, wenn es Neues gibt. Ohne Details."}
        </span>
      </span>
      {(state === "an" || state === "aus") && (
        <button
          type="button"
          disabled={busy}
          onClick={state === "an" ? ausschalten : einschalten}
          role="switch"
          aria-checked={state === "an"}
          aria-label="Mitteilungen aufs Handy"
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${state === "an" ? "bg-amber" : "bg-ink-3"}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${state === "an" ? "left-6" : "left-1"}`} />
        </button>
      )}
    </div>
  );
}
