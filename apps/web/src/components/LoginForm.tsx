"use client"

import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useState, type FormEvent } from "react"
import { InlineSpinner } from "./LoadingStates"

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      })
      if (result?.error) {
        setError(result.code === "rate_limited" ? "Se alcanzó el límite de intentos de acceso. Probá nuevamente dentro de 15 minutos." : "Email o contraseña incorrectos, o cuenta inactiva.")
        return
      }
      router.replace("/")
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar sesión.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-pine px-4 py-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,#2e7d4f_0,transparent_38%),radial-gradient(circle_at_85%_80%,#1b5e3f_0,transparent_42%)]" />
      <div className="absolute inset-x-0 bottom-0 h-2 bg-sage" />
      <section className="relative z-10 w-full max-w-md rounded-3xl border border-white/20 bg-white p-7 shadow-2xl sm:p-9">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pine text-2xl text-white">✦</div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.25em] text-fern">Misiones · Argentina</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-ink">Alerta en Rutas</h1>
          <p className="mt-2 text-sm text-ink-muted">Ingresá con tu cuenta institucional o ciudadana.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5" aria-busy={submitting}>
          <div>
            <label htmlFor="login-email" className="mb-2 block text-sm font-bold text-ink">Email</label>
            <input id="login-email" data-testid="login-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-ink outline-none focus:border-fern focus:ring-2 focus:ring-mint" />
          </div>
          <div>
            <label htmlFor="login-password" className="mb-2 block text-sm font-bold text-ink">Contraseña</label>
            <input id="login-password" data-testid="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-line bg-canvas px-4 py-3 text-ink outline-none focus:border-fern focus:ring-2 focus:ring-mint" />
          </div>
          {error && <p role="alert" className="rounded-xl bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">{error}</p>}
          <button data-testid="login-submit" type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pine px-4 py-3 font-bold text-white transition hover:bg-pine-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fern disabled:opacity-60">
            {submitting && <InlineSpinner />}{submitting ? "Iniciando sesión" : "Iniciar sesión"}
          </button>
        </form>
        <Link href="/registro" className="mt-5 inline-block text-sm font-semibold text-pine underline">Crear cuenta ciudadana</Link>
      </section>
    </main>
  )
}
