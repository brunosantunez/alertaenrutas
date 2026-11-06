import Link from "next/link"

export function HttpErrorPage({ code, title, detail, href, action }: { code: string; title: string; detail: string; href: string; action: string }) {
  return (
    <main className="flex min-h-screen items-center bg-canvas px-5 py-12 text-ink">
      <section className="mx-auto w-full max-w-2xl border-l-4 border-fern bg-white px-7 py-10 shadow-card sm:px-12">
        <p className="text-sm font-semibold text-fern">Alerta en Rutas</p>
        <p className="mt-8 text-7xl font-bold tracking-tight text-pine sm:text-8xl">{code}</p>
        <h1 className="mt-5 text-2xl font-bold sm:text-3xl">{title}</h1>
        <p className="mt-3 max-w-lg leading-7 text-ink-muted">{detail}</p>
        <Link href={href} className="mt-8 inline-flex rounded-xl bg-pine px-5 py-3 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fern">{action}</Link>
      </section>
    </main>
  )
}
