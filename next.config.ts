import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    root: path.join(__dirname),
  },
  // Defense in depth alongside Caddy's security headers (Caddyfile) — these
  // apply even in dev or if the app is ever reached without going through
  // the reverse proxy. HSTS is intentionally left to Caddy, since it only
  // makes sense once TLS is actually terminated.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
