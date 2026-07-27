import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable only for Docker/permanent-host images.
  ...(process.env.DOCKER_BUILD === "1" ? { output: "standalone" as const } : {}),
};

export default nextConfig;
