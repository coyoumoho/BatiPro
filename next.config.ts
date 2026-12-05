import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  devIndicators: false,
  // Allow the preview panel proxy to access the dev server without
  // cross-origin request blocking. This fixes the "loading freeze" where
  // the preview iframe can't load _next/* assets.
  allowedDevOrigins: ["*.space-z.ai", "*.z.ai", "localhost"],
};

export default nextConfig;
