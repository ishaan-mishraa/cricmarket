import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Photos are 500px wide at most. Few widths and a long cache keep us inside Vercel's monthly image limit.
    // A new photo always has a new address, so a cached one never goes stale.
    deviceSizes: [256, 512],
    imageSizes: [128],
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [
      { protocol: 'https', hostname: 'static.cricbuzz.com', pathname: '/a/img/**' },
      { protocol: 'https', hostname: 'upload.wikimedia.org', pathname: '/wikipedia/commons/**' },
      { protocol: 'https', hostname: 'thumb.wikimedia.org', pathname: '/wikipedia/commons/**' },
    ],
  },
};

export default nextConfig;
