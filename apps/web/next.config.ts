import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: ["@alerta/api", "@alerta/db", "@alerta/shared"],
}

export default nextConfig
