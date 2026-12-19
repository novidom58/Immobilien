"use client";

import { useRouter } from "next/navigation";
import { KeyHub } from "@/components/novidom360/KeyHub";
import { areaHref } from "@/components/novidom360/areas";

/** Variante 2 · Goldlinie: der Logo-Schlüssel zeichnet sich zuerst als Goldlinie, dann wie gehabt. */
export function GoldLineKey() {
  const router = useRouter();
  return <KeyHub drawIntro onSelect={(id) => router.push(areaHref(id))} />;
}
