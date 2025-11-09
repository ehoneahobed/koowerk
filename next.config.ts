import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  images: {
    unoptimized: true,
  },
  typedRoutes: true,
  experimental: {
    // This config allows you to enable the experimental navigaion API forbidden and unauthorized
    authInterrupts: true,
    typedEnv: true,
    turbopackFileSystemCacheForDev: true,
  },
};

export default nextConfig;
