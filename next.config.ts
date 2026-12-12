import type { NextConfig } from "next";

/** Pages from the retired accounts and player-reports features. Old links land somewhere useful. */
const RETIRED = [
  { source: "/login", destination: "/" },
  { source: "/signup", destination: "/" },
  { source: "/check-email", destination: "/" },
  { source: "/forgot-password", destination: "/" },
  { source: "/reset-password", destination: "/" },
  { source: "/verify-email", destination: "/" },
  { source: "/me", destination: "/" },
  { source: "/u/:username", destination: "/" },
  { source: "/community", destination: "/gear" },
  { source: "/report/:path*", destination: "/gear" },
] as const;

const nextConfig: NextConfig = {
  // Keeps the dev-only indicator off the phone tab bar and the media credits at the bottom of the screen.
  devIndicators: { position: "top-left" },
  async redirects() {
    return RETIRED.map((route) => ({ ...route, permanent: true }));
  },
};

export default nextConfig;
