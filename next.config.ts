import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: '/missoes', destination: '/kanban', permanent: false }];
  }
};

export default nextConfig;
