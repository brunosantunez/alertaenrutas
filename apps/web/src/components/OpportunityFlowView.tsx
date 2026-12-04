"use client"

import { useState, type FormEvent } from "react"
import { useMutation } from "@tanstack/react-query"
import { useTRPC } from "@/lib/trpc"

type MessageForm = {
  email: string
  subject: string
  message: string
}

const emptyForm: MessageForm = { email: "", subject: "", message: "" }

export function OpportunityFlowView() {
  const trpc = useTRPC()
  const [form, setForm] = useState<MessageForm>(emptyForm)
  const [preview, setPreview] = useState<MessageForm | null>(null)
  const sendEmail = useMutation(trpc.opportunities.sendEmail.mutationOptions({
    onSuccess: () => {
      setPreview({ email: form.email.trim(), subject: form.subject.trim(), message: form.message.trim() })
    },
  }))

  function submitMessage(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setPreview(null)
    sendEmail.mutate({ email: form.email.trim(), subject: form.subject.trim(), message: form.message.trim() })
  }

  return (
    <div className="space-y-7">
      <header className="road-hero rounded-[1.75rem] px-6 py-8 text-white sm:px-9 sm:py-10">
        <div className="relative z-10 max-w-3xl">
          <p className="mb-3 text-sm font-semibold text-amber-200">Automatización de oportunidades</p>
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Un mensaje claro, desde la oportunidad hasta Gmail.</h2>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-white/75">Prepará un correo de contacto y mostrale a tu equipo cómo la plataforma entrega el mensaje al destinatario.</p>
        </div>
      </header>

      <section aria-labelledby="opportunity-flow-title">
        <div className="mb-4">
          <h3 id="opportunity-flow-title" className="text-xl font-bold text-pine">Flujo de envío</h3>
          <p className="mt-1 text-sm text-ink-muted">Cada paso tiene una responsabilidad visible para la demostración.</p>
        </div>
        <ol className="grid gap-3 lg:grid-cols-3">
          <FlowStep number="1" title="Completás el mensaje" detail="Destinatario, asunto y contenido quedan listos para revisar." />
          <FlowStep number="2" title="La oportunidad dispara el flujo" detail="n8n recibe los datos y prepara el envío con Gmail." />
          <FlowStep number="3" title="Gmail entrega" detail="El destinatario recibe el correo, incluso si termina en Spam." />
        </ol>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)]">
        <form onSubmit={submitMessage} className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7" data-testid="opportunity-message-form">
          <div className="mb-5 border-b border-line pb-4">
            <h3 className="text-lg font-bold text-pine">Preparar correo</h3>
            <p className="mt-1 text-sm text-ink-muted">Escribí el contenido que querés mostrar en la presentación.</p>
          </div>
          <div className="grid gap-4">
            <label className="grid gap-1.5 text-sm font-semibold text-ink" htmlFor="flow-email">
              Email de destino
              <input id="flow-email" data-testid="flow-email" type="email" required maxLength={255} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="form-input" placeholder="contacto@organismo.gob.ar" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-ink" htmlFor="flow-subject">
              Asunto
              <input id="flow-subject" data-testid="flow-subject" required maxLength={160} value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} className="form-input" placeholder="Seguimiento de la oportunidad" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-ink" htmlFor="flow-message">
              Mensaje
              <textarea id="flow-message" data-testid="flow-message" required minLength={2} maxLength={4000} rows={7} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} className="form-input" placeholder="Hola, nos comunicamos para continuar la propuesta..." />
            </label>
            {sendEmail.error && <p role="alert" className="text-sm font-semibold text-danger">{sendEmail.error.message}</p>}
            <button type="submit" data-testid="send-opportunity-email" disabled={sendEmail.isPending} className="road-action w-full rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-wait disabled:opacity-60 sm:w-fit">{sendEmail.isPending ? "Enviando correo…" : "Enviar correo"}</button>
          </div>
        </form>

        <aside className="rounded-2xl border border-line bg-pine p-5 text-white shadow-card sm:p-7" aria-live="polite">
          <p className="text-sm font-semibold text-amber-200">Vista del correo</p>
          {preview ? (
            <div className="mt-5 space-y-4">
              <div><p className="text-xs text-white/55">Para</p><p className="mt-1 break-all font-semibold">{preview.email}</p></div>
              <div><p className="text-xs text-white/55">Asunto</p><p className="mt-1 font-semibold">{preview.subject}</p></div>
              <div><p className="text-xs text-white/55">Mensaje</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-white/80">{preview.message}</p></div>
              <p role="status" className="border-t border-white/15 pt-4 text-sm text-amber-100">Correo enviado: la ruta n8n → Gmail confirmó el envío.</p>
            </div>
          ) : (
            <p className="mt-5 text-sm leading-6 text-white/70">Completá el formulario para ver cómo quedaría el correo antes de presentarlo.</p>
          )}
        </aside>
      </section>
    </div>
  )
}

function FlowStep({ number, title, detail }: { number: string; title: string; detail: string }) {
  return (
    <li className="road-card rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="flex items-start gap-4">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint font-bold text-pine">{number}</span>
        <div><h4 className="font-bold text-pine">{title}</h4><p className="mt-1 text-sm leading-6 text-ink-muted">{detail}</p></div>
      </div>
    </li>
  )
}
