import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
    allowedDevOrigins: ['192.168.10.10'],
    output: 'standalone', // Dockerコンテナ起動用
    serverExternalPackages: ['@valkey/valkey-glide'],
};

export default nextConfig;
