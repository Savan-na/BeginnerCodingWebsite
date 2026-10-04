import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "Content-Security-Policy", value: [
        "default-src 'self'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
        "style-src 'self' 'unsafe-inline'", "worker-src 'self'", "connect-src 'self'" + (process.env.NODE_ENV === "development" ? " ws: wss:" : ""),
        "img-src 'self' data:", "font-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'",
      ].join("; ") },
    ] }];
  },
};
export default config;
