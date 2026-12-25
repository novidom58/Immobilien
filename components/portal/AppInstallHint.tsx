"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Share, Smartphone, X } from "lucide-react";

// «Zum Startbildschirm hinzufügen»: Auf Android (Chrome) ein Knopf, der die
// Installation startet, auf dem iPhone (Safari) eine kurze Anleitung. Erscheint
// nicht, wenn das Portal schon als App läuft oder der Hinweis weggeklickt wurde.

const KEY = "nd-app-hinweis-weg";
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function standalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
function dismissed() {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
function iosSafari() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
}

const noop = () => () => {};

export function AppInstallHint() {
  const zeigeIos = useSyncExternalStore(noop, () => iosSafari() && !standalone() && !dismissed(), () => false);
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [weg, setWeg] = useState(false);

  useEffect(() => {
    // Service Worker anmelden, damit Chrome das Portal als App anbietet
    navigator.serviceWorker?.register("/sw.js").catch(() => undefined);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      if (!standalone() && !dismissed()) setPrompt(e as InstallEvent);
    };
    const onInstalled = () => setWeg(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (weg || (!prompt && !zeigeIos)) return null;

  function schliessen() {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      // ohne Speicher erscheint der Hinweis beim nächsten Mal wieder
    }
    setWeg(true);
  }

  async function installieren() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") setWeg(true);
    setPrompt(null);
  }

  return (
    <div className="relative mb-4 flex items-start gap-3 rounded-[20px] border border-amber/30 bg-white p-4 pr-11">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber text-white">
        <Smartphone className="h-5 w-5" strokeWidth={1.8} />
      </span>
      <div className="min-w-0">
        <div className="text-[15px] font-semibold text-ivory">NoviDom als App aufs Handy</div>
        {prompt ? (
          <>
            <p className="mt-0.5 text-[13px] leading-snug text-ivory-dim">Mit einem Tipp auf dem Startbildschirm, wie eine App. Ohne App Store, kostenlos.</p>
            <button type="button" onClick={installieren} className="mt-2.5 rounded-full bg-amber px-4 py-2 text-[13px] font-semibold text-white">
              Zum Startbildschirm hinzufügen
            </button>
          </>
        ) : (
          <p className="mt-0.5 text-[13px] leading-snug text-ivory-dim">
            Unten auf <Share className="mx-0.5 inline h-4 w-4 -translate-y-0.5 text-amber" aria-label="Teilen" /> tippen, dann «Zum Home-Bildschirm». So öffnen Sie Ihr Portal
            mit einem Tipp, wie eine App.
          </p>
        )}
      </div>
      <button type="button" onClick={schliessen} aria-label="Hinweis schliessen" className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-ivory-dim hover:bg-ink-2">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
