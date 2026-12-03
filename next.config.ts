import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    minimumCacheTTL: 31536000,
    // Only hosts the site actually serves images from. A wildcard ("**") turned /_next/image into
    // an open resizing proxy for any https URL (bandwidth/cost abuse, with 1-year caching).
    // Add a host here if product images are ever stored somewhere new.
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co', pathname: '/storage/v1/object/**' }, // product uploads
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'images.pexels.com' },
    ],
  },
};

export default nextConfig;
