// Next.js config. Cache Components with Partial Prefetching is the recommended setup
// for new Next.js 16 apps: links prefetch only the static parts of a page.
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
