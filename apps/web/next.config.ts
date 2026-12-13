import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@nirman/shared", "@nirman/database", "@nirman/sales-knowledge"],
  poweredByHeader: false,
};

export default nextConfig;
