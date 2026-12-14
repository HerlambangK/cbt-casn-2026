import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: false,
  },
  serverExternalPackages: ["pdf-parse"],
};

export default nextConfig;
