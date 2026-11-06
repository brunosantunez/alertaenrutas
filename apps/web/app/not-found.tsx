import { HttpErrorPage } from "@/components/HttpErrorPage"

export default function NotFound() {
  return <HttpErrorPage code="404" title="No encontramos esta página" detail="Revisá la dirección o volvé al inicio para seguir trabajando." href="/" action="Volver al inicio" />
}
