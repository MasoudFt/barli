import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { agentFeedback: true,  cpus: 1, serverActions: {
    bodySizeLimit: "6mb",
  } },
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: [
    "192.168.26.197",
    "127.0.0.1",
    "localhost",
    "http://192.168.26.197:3000",
  ],
  images: {
    unoptimized: true,
  },
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
