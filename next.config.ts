import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return ["/", "/login", "/signup", "/impressum", "/datenschutz", "/dashboard/:path*", "/warteliste/:path*"].map(source => ({
      source,
      destination: source === "/" ? "/en" : "/en" + source,
      permanent: false,
    }));
  },
  // The stage paints the icon of an original onto its bricks. That needs a picture from our own address.
  images: { remotePatterns: [{ protocol: "https", hostname: "tr.rbxcdn.com" }], imageSizes: [48, 256] },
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
