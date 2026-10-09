import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Providers } from "@/lib/trpc"
import "leaflet/dist/leaflet.css"
import "./globals.css"

export const metadata: Metadata = {
  title: "Alerta en Rutas",
  description: "Gestión de organismos e incidentes viales en Misiones",
  icons: {
    icon: "/branding/favicon.ico",
    apple: "/branding/alerta-en-rutas-180.png",
  },
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
