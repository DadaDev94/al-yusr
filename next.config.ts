import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Année du copyright, fixée à la construction (une date ne peut pas être calculée dans une page pré-générée).
  env: { BUILD_YEAR: String(new Date().getFullYear()) },
  cacheComponents: true,
  experimental: {
    // Enregistrements audio du test de niveau (≈ 3 min max en Opus).
    // Vercel plafonne le corps des requêtes à 4,5 Mo.
    serverActions: { bodySizeLimit: "4mb" },
  },
  partialPrefetching: true,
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
