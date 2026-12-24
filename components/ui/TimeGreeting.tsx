"use client";

import { useSyncExternalStore } from "react";
import { greetingFor } from "@/lib/greeting";

const noop = () => () => {};

/**
 * «Guten Morgen», «Guten Tag» oder «Guten Abend» nach der Uhr des Besuchers.
 * Auf dem Server (ohne Uhrzeit des Besuchers) steht zuerst «Willkommen».
 */
export function TimeGreeting({ fallback = "Willkommen" }: { fallback?: string }) {
  const text = useSyncExternalStore(
    noop,
    () => greetingFor(new Date().getHours()),
    () => fallback,
  );
  return <>{text}</>;
}
