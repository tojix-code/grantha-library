import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Cache Components is off: this app's pages read the session (cookies)
     and the database on every request, so they must render dynamically.
     With it on, Next 16 tries to prerender them at build time and fails. */
  cacheComponents: false,
};

export default nextConfig;
