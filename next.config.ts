import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow the hosted preview address to load dev assets (styles and scripts).
  allowedDevOrigins: [
    "pv-490a6787ad82-cff8ca88-2b54-4902-8795-680356dd1d4a.style.dev",
    "pv-490a6787ad82-a37l-9c3e853a-6f72-412f-804c-80ce118c35b8.freebuff.site"
  ],
  // Keep the dev badge out of the way while previewing the design.
  devIndicators: false,
};

export default nextConfig;
