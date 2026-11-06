"use client"

import { HttpErrorPage } from "@/components/HttpErrorPage"

export default function ErrorPage() {
  return <HttpErrorPage code="500" title="No pudimos cargar la página" detail="Hubo un problema en el servidor. Intentá cargar de nuevo; si continúa, avisá al equipo de soporte." href="/" action="Volver al inicio" />
}
