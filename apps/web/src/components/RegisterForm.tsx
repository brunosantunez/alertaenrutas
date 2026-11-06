"use client"

import { useMutation } from "@tanstack/react-query"
import { signIn } from "next-auth/react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { registrationSchema } from "@alerta/shared"
import { Field } from "./Field"
import { InlineSpinner } from "./LoadingStates"

export function RegisterForm() {
  const trpc = useTRPC()
  const router = useRouter()
  const register = useMutation(trpc.citizens.register.mutationOptions())
  const [name, setName] = useState<string>("")
  const [email, setEmail] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [feedback, setFeedback] = useState<string>("")
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; email?: string; password?: string }>({})

  async function submitRegistration(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setFeedback("")
    const parsed = registrationSchema.safeParse({ name, email, password })
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors
      setFieldErrors({ name: fields.name?.[0], email: fields.email?.[0], password: fields.password?.[0] })
      return
    }
    setFieldErrors({})
    try {
      await register.mutateAsync(parsed.data)
      const result = await signIn("credentials", { email, password, redirect: false })
      if (result?.error) throw new Error("La cuenta se creó, pero no se pudo iniciar sesión. Ingresá desde la pantalla de acceso.")
      router.replace("/mi-perfil")
      router.refresh()
    } catch {
      setFeedback("No pudimos crear la cuenta. Revisá los datos e intentá de nuevo.")
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-pine px-4 py-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,#2e7d4f_0,transparent_38%),radial-gradient(circle_at_85%_80%,#1b5e3f_0,transparent_42%)]" />
      <section className="relative z-10 w-full max-w-md rounded-3xl border border-white/20 bg-white p-7 shadow-2xl sm:p-9">
        <p className="text-xs font-bold uppercase tracking-widest text-fern">Reporte ciudadano</p>
        <h1 className="mt-2 text-3xl font-bold">Crear cuenta</h1>
        <p className="mt-2 text-sm text-ink-muted">Con esta cuenta podrás reportar incidentes y consultar solo tus propios reportes.</p>
        <form data-testid="citizen-registration-form" onSubmit={submitRegistration} noValidate className="mt-7 space-y-4">
          <Field label="Nombre" id="registration-name"><input id="registration-name" data-testid="registration-name" required minLength={2} maxLength={160} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? "registration-name-error" : undefined} className="form-input" />{fieldErrors.name && <p id="registration-name-error" className="mt-1 text-sm text-danger">{fieldErrors.name}</p>}</Field>
          <Field label="Email" id="registration-email"><input id="registration-email" data-testid="registration-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? "registration-email-error" : undefined} className="form-input" />{fieldErrors.email && <p id="registration-email-error" className="mt-1 text-sm text-danger">{fieldErrors.email}</p>}</Field>
          <Field label="Contraseña (mínimo 12 caracteres)" id="registration-password"><input id="registration-password" data-testid="registration-password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? "registration-password-error" : undefined} className="form-input" />{fieldErrors.password && <p id="registration-password-error" className="mt-1 text-sm text-danger">{fieldErrors.password}</p>}</Field>
          {feedback && <p role="alert" className="text-sm font-semibold text-danger">{feedback}</p>}
          <button type="submit" data-testid="registration-submit" disabled={register.isPending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pine px-4 py-3 font-bold text-white disabled:opacity-60">{register.isPending && <InlineSpinner />}{register.isPending ? "Registrando cuenta" : "Crear cuenta ciudadana"}</button>
        </form>
        <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-pine underline">Ya tengo cuenta</Link>
      </section>
    </main>
  )
}
