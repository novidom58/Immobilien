"use client";

import dynamic from "next/dynamic";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

// WebGL nur im Browser laden. Ohne WebGL (alte Geräte) kommt der flache
// Logo-Schlüssel mit derselben Goldlinie und denselben drei Bereichen.
export const BrassKeyLazy = dynamic(
  async () => {
    if (hasWebGL()) return (await import("./BrassKey3D")).default;
    return (await import("./GoldLineKey")).GoldLineKey;
  },
  { ssr: false, loading: () => <div className="h-[560px] sm:h-[480px]" /> },
);
