import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // firebase-admin must stay a Node dependency in route handlers.
  serverExternalPackages: ["firebase-admin"],
};

export default nextConfig;
