import type { NextConfig } from "next";

// Cache Components вимкнено свідомо на етапі 1: сторінки рендеряться динамічно
// (сесія, модерація, ціни). Міграція на Cache Components — окрема задача.
const nextConfig: NextConfig = {
  cacheComponents: false,
  serverExternalPackages: ["sharp"],
  experimental: {
    serverActions: { bodySizeLimit: "25mb" },
  },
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
