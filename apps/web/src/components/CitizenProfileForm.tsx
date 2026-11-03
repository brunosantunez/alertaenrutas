"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { citizenSexes, citizenSexLabels, type CitizenSex } from "@alerta/shared"
import { useRouter } from "next/navigation"
import { useEffect, useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"
import { DetailSkeleton, InlineSpinner } from "./LoadingStates"

type ProfileForm = {
  name: string
  lastName: string
  dni: string
  phone: string
  sex: CitizenSex | ""
  birthDate: string
  residence: string
}

const emptyForm: ProfileForm = { name: "", lastName: "", dni: "", phone: "", sex: "", birthDate: "", residence: "" }

export function CitizenProfileForm() {
  const trpc = useTRPC()
  const router = useRouter()
  const queryClient = useQueryClient()
  const profile = useQuery(trpc.citizens.profile.queryOptions())
  const [form, setForm] = useState<ProfileForm>(emptyForm)
  const [initialized, setInitialized] = useState<boolean>(false)

  useEffect(() => {
    if (!profile.data || initialized) return
    setForm({
      name: profile.data.name,
      lastName: profile.data.lastName ?? "",
      dni: profile.data.dni ?? "",
      phone: profile.data.phone ?? "",
      sex: profile.data.sex ?? "",
      birthDate: profile.data.birthDate ? new Date(profile.data.birthDate).toISOString().slice(0, 10) : "",
      residence: profile.data.residence ?? "",
    })
    setInitialized(true)
  }, [profile.data, initialized])

  const updateProfile = useMutation(trpc.citizens.updateProfile.mutationOptions({
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: trpc.citizens.profile.queryKey() })
      router.replace("/reportar")
      router.refresh()
    },
  }))

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (form.sex === "") return
    updateProfile.mutate({ ...form, sex: form.sex })
  }

  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-card">
      <div className="bg-pine px-6 py-7 text-white sm:px-8"><p className="text-xs font-bold uppercase tracking-[0.2em] text-mint">Cuenta ciudadana</p><h2 className="mt-2 text-2xl font-bold sm:text-3xl">Tus datos personales</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/75">Completá tu ficha una vez para poder registrar reportes. La cuenta de acceso y los datos personales se gestionan por separado.</p></div>
      {profile.isPending && <div className="p-6"><DetailSkeleton /></div>}
      {profile.error && <p role="alert" className="p-6 text-sm text-danger">{profile.error.message}</p>}
      {profile.data && <form data-testid="citizen-profile-form" onSubmit={submit} className="p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap justify-between gap-3 rounded-xl border border-line bg-canvas p-4 text-sm"><span><strong>Email de acceso:</strong> {profile.data.email}</span><span className="font-semibold text-fern">{profile.data.lastName && profile.data.dni && profile.data.phone && profile.data.sex && profile.data.birthDate && profile.data.residence ? "Ficha completa" : "Ficha pendiente"}</span></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" id="profile-name"><input id="profile-name" data-testid="profile-name" required minLength={2} maxLength={160} autoComplete="given-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="form-input" /></Field>
          <Field label="Apellido" id="profile-last-name"><input id="profile-last-name" data-testid="profile-last-name" required minLength={2} maxLength={160} autoComplete="family-name" value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} className="form-input" /></Field>
          <Field label="DNI" id="profile-dni"><input id="profile-dni" data-testid="profile-dni" required inputMode="numeric" pattern="[0-9]{6,10}" maxLength={10} value={form.dni} onChange={(event) => setForm({ ...form, dni: event.target.value })} className="form-input" /></Field>
          <Field label="Número de teléfono" id="profile-phone"><input id="profile-phone" data-testid="profile-phone" type="tel" required minLength={6} maxLength={30} autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="form-input" /></Field>
          <Field label="Sexo" id="profile-sex"><select id="profile-sex" data-testid="profile-sex" required value={form.sex} onChange={(event) => setForm({ ...form, sex: event.target.value as CitizenSex | "" })} className="form-input"><option value="">Seleccionar opción</option>{citizenSexes.map((sex) => <option key={sex} value={sex}>{citizenSexLabels[sex]}</option>)}</select></Field>
          <Field label="Fecha de nacimiento" id="profile-birth-date"><input id="profile-birth-date" data-testid="profile-birth-date" type="date" required value={form.birthDate} onChange={(event) => setForm({ ...form, birthDate: event.target.value })} className="form-input" /></Field>
          <div className="sm:col-span-2"><Field label="Localidad y provincia de residencia" id="profile-residence"><input id="profile-residence" data-testid="profile-residence" required minLength={3} maxLength={200} autoComplete="address-level2" placeholder="Ej. Posadas, Misiones" value={form.residence} onChange={(event) => setForm({ ...form, residence: event.target.value })} className="form-input" /></Field></div>
        </div>
        {updateProfile.error && <p role="alert" className="mt-5 rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger">{updateProfile.error.message}</p>}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6"><p className="max-w-sm text-sm text-ink-muted">Podrás volver a esta ficha desde «Mi perfil» cuando necesites actualizar tus datos.</p><button type="submit" data-testid="save-citizen-profile" disabled={updateProfile.isPending} className="inline-flex items-center gap-2 rounded-xl bg-pine px-5 py-3 text-sm font-bold text-white hover:bg-pine-soft disabled:opacity-60">{updateProfile.isPending && <InlineSpinner />}{updateProfile.isPending ? "Guardando perfil" : "Guardar y continuar"}</button></div>
      </form>}
    </section>
  )
}
