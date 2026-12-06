import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
    qualities: [70, 75],
  },
  // Kaufen und Verkaufen sind getrennte Seiten. Alte Links (Flyer, Mails,
  // Google) führen weiter auf die Verkaufsseite.
  async redirects() {
    return [{ source: "/leistungen/kaufen-verkaufen", destination: "/leistungen/verkaufen", permanent: true }];
  },
  // Sicherheits-Header für alle Seiten. Bewusst ohne vollständige
  // Content-Security-Policy, damit Cal.com, Giraffe360 und Supabase weiter laufen;
  // frame-ancestors verhindert, dass fremde Seiten uns einbetten (Clickjacking).
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
