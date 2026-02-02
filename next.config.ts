import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enable React strict mode for better development experience
  reactStrictMode: true,

  // Output configuration for Capacitor
  output: process.env.CAPACITOR_BUILD === 'true' ? 'export' : undefined,

  // Image optimization (disabled for static export when building for Capacitor)
  images: {
    unoptimized: process.env.CAPACITOR_BUILD === 'true',
  },

  // Trailing slash for better Capacitor compatibility
  trailingSlash: true,

  // Environment variables available to the browser
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
  },

  // Allowed Dev Origins
  // Note: This matches "In a future major version... allowedDevOrigins" warning
  // In Next.js 14+, it is experimental.allowedOrigins
  experimental: {
    // @ts-ignore
    allowedOrigins: ['192.168.29.165', 'localhost', '127.0.0.1'],
  },
};

export default nextConfig;
