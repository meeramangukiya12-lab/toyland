import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Keep Turbopack scoped to this app even though the repo root has its own package.json.
  turbopack: { root: __dirname },
};

export default nextConfig;
