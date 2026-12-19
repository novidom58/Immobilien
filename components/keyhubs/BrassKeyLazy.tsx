"use client";

import dynamic from "next/dynamic";

// WebGL nur im Browser laden
export const BrassKeyLazy = dynamic(() => import("./BrassKey3D"), {
  ssr: false,
  loading: () => <div className="h-[360px] sm:h-[480px]" />,
});
