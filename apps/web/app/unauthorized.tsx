import { HttpErrorPage } from "@/components/HttpErrorPage"

export default function Unauthorized() {
  return <HttpErrorPage code="401" title="Necesitás iniciar sesión" detail="Tu sesión terminó o todavía no ingresaste. Iniciá sesión para continuar." href="/login" action="Ir al inicio de sesión" />
}
