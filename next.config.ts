import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return ["/", "/login", "/signup", "/impressum", "/datenschutz", "/dashboard/:path*", "/warteliste/:path*"].map(source => ({
      source,
      destination: source === "/" ? "/en" : "/en" + source,
      permanent: false,
    }));
  },
  cacheComponents: true,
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
