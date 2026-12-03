/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  compiler: { removeConsole: { exclude: ["error"] } },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    ] }, { source: "/((?!widget).*)", headers: [{ key: "X-Frame-Options", value: "DENY" }] }];
  },
  // Código do cliente quebrado em muitos chunks pequenos (sem source maps).
  webpack(config, { dev, isServer }) {
    if (!dev && !isServer) config.optimization.splitChunks = { chunks: "all", minSize: 4000, maxSize: 18000 };
    return config;
  },
};
