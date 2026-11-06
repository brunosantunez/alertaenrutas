import { HttpErrorPage } from "@/components/HttpErrorPage"

export default function Forbidden() {
  return <HttpErrorPage code="403" title="No tenés acceso a esta sección" detail="Tu cuenta no tiene permiso para abrir esta página. Volvé a tu espacio de trabajo." href="/inicio" action="Volver al inicio" />
}
