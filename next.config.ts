import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Cache Components is off: this app's pages read the session (cookies)
     and the database on every request, so they must render dynamically.
     With it on, Next 16 tries to prerender them at build time and fails. */
  cacheComponents: false,
  // Book covers and the hero photo go through Next image optimization,
  // so a 1.3 MB uploaded cover is served as a small resized WebP at
  // card size instead of the full original on every page.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
};

export default nextConfig;
