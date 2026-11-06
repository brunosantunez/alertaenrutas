import type { NextConfig } from "next"
import path from "node:path"

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  transpilePackages: ["@alerta/api", "@alerta/db", "@alerta/shared"],
  experimental: { authInterrupts: true, agentUpgrade: "security" },
}

export default nextConfig
