"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { ClientProfileForm } from "./ClientProfileForm"
import { ContactPanel } from "./ContactPanel"
import { CrmActivityPanel } from "./CrmActivityPanel"
import { Field } from "./Field"
import { DetailSkeleton, InlineSpinner } from "./LoadingStates"

type UserForm = { name: string; email: string; password: string }
const emptyUserForm: UserForm = { name: "", email: "", password: "" }

export function OrganizationDetails({ id }: { id: string }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const organization = useQuery(trpc.organizations.get.queryOptions({ id }))
  const districts = useQuery(trpc.incidentCatalog.districts.queryOptions())
  const [userForm, setUserForm] = useState<UserForm>(emptyUserForm)
  const [feedback, setFeedback] = useState<string>("")
  const [selectedDistrictIds, setSelectedDistrictIds] = useState<string[]>([])

  useEffect(() => {
    if (organization.data) setSelectedDistrictIds(organization.data.districts.map((coverage) => coverage.districtId))
  }, [organization.data])

  async function refreshOrganization(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: trpc.organizations.get.queryKey({ id }) })
    await queryClient.invalidateQueries({ queryKey: trpc.organizations.list.queryKey() })
  }

  const createUser = useMutation(
    trpc.users.create.mutationOptions({
      onSuccess: async () => {
        setUserForm(emptyUserForm)
        setFeedback("Usuario agregado. Activá el acceso cuando el perfil y la cobertura estén listos.")
        await refreshOrganization()
      },
    }),
  )
  const activate = useMutation(trpc.organizations.reactivate.mutationOptions({
    onSuccess: async () => {
      setFeedback("Acceso institucional activado.")
      await refreshOrganization()
    },
  }))
  const setDistricts = useMutation(trpc.organizations.setDistricts.mutationOptions({
    onSuccess: async () => {
      setFeedback("Cobertura territorial actualizada.")
      await refreshOrganization()
    },
  }))

  function submitUser(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    createUser.mutate({
      organizationId: id,
      name: userForm.name,
      email: userForm.email,
      password: userForm.password,
    })
  }

  if (organization.isPending) return <div className="mt-7"><DetailSkeleton /></div>
  if (organization.error) return <p role="alert" className="mt-7 text-sm text-danger">{organization.error.message}</p>
  if (!organization.data) throw new Error(`No se recibieron los datos del cliente ${id}.`)

  return (
    <>
      <ClientProfileForm client={organization.data} onSaved={refreshOrganization} />
      <section className="mt-7 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-fern">Acceso institucional</p>
        <h3 className="mt-2 text-xl font-bold">Usuarios y activación</h3>
        {feedback && <p role="status" className="mt-4 text-sm font-semibold text-success">{feedback}</p>}
        {!organization.data?.profile && <p className="mt-4 rounded-xl border border-caution/30 bg-caution-bg px-4 py-3 text-sm text-ink">Asigná primero un perfil de interfaz en la ficha para poder agregar usuarios.</p>}
        <div className="mt-7 border-t border-line pt-5">
          <h4 className="font-bold">Usuarios con acceso</h4>
          <p className="mt-1 text-sm text-ink-muted">Todos utilizan el perfil asignado al cliente. En borrador aún no pueden iniciar sesión.</p>
          <div className="mt-4 divide-y divide-line">
            {organization.data?.users.map((user) => <div key={user.id} className="flex justify-between gap-3 py-3 text-sm"><span><strong>{user.name}</strong><span className="ml-2 text-ink-muted">{user.email}</span></span><span className="text-ink-faint">{user.active ? "Activo" : "Inactivo"}</span></div>)}
          </div>
          <form onSubmit={submitUser} className="mt-5 grid gap-3 border-t border-line pt-5 md:grid-cols-3">
            <Field label="Nombre" id="new-user-name"><input id="new-user-name" data-testid="new-user-name" required minLength={2} maxLength={160} value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} className="form-input" /></Field>
            <Field label="Email" id="new-user-email"><input id="new-user-email" data-testid="new-user-email" type="email" required value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} className="form-input" /></Field>
            <Field label="Contraseña inicial" id="new-user-password"><input id="new-user-password" data-testid="new-user-password" type="password" autoComplete="new-password" required minLength={12} value={userForm.password} onChange={(event) => setUserForm({ ...userForm, password: event.target.value })} className="form-input" /></Field>
            {createUser.error && <p role="alert" className="text-sm text-danger md:col-span-3">{createUser.error.message}</p>}
            <button data-testid="save-user" type="submit" disabled={createUser.isPending || !organization.data?.profile} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 md:col-span-3 md:justify-self-start">Agregar usuario</button>
          </form>
        </div>
        {organization.data && organization.data.status !== "ACTIVE" && <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-mist/50 p-4"><p className="text-sm text-ink-muted">Para activar el acceso se requieren perfil, al menos un usuario y cobertura territorial.</p><button type="button" onClick={() => activate.mutate({ id })} disabled={activate.isPending || !organization.data.profile || organization.data.users.length === 0 || organization.data.districts.length === 0} className="rounded-xl bg-fern px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{organization.data.status === "DRAFT" ? "Activar acceso" : "Reactivar acceso"}</button></div>}
        {activate.error && <p role="alert" className="mt-3 text-sm text-danger">{activate.error.message}</p>}
      </section>
      <section className="mt-7 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-fern">Jurisdicción operativa</p><h3 className="mt-1 text-lg font-bold">Distritos que atiende</h3>
        <p className="mt-1 text-sm text-ink-muted">El distrito principal de la ficha identifica su sede; marcá aquí los distritos donde podrá recibir alertas.</p>
        {districts.error && <p role="alert" className="mt-3 text-sm text-danger">{districts.error.message}</p>}
        {districts.data?.length === 0 && <p className="mt-3 text-sm text-ink-muted">Creá distritos desde Administración para configurar la cobertura.</p>}
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {districts.data?.map((district) => <label key={district.id} className="flex items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2 text-sm"><input type="checkbox" data-testid={`coverage-${district.id}`} checked={selectedDistrictIds.includes(district.id)} onChange={(event) => setSelectedDistrictIds((current) => event.target.checked ? [...current, district.id] : current.filter((value) => value !== district.id))} />{district.name}</label>)}
        </div>
        <button type="button" onClick={() => setDistricts.mutate({ id, districtIds: selectedDistrictIds })} disabled={setDistricts.isPending} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{setDistricts.isPending && <InlineSpinner />}Guardar cobertura</button>
        {setDistricts.error && <p role="alert" className="mt-3 text-sm text-danger">{setDistricts.error.message}</p>}
      </section>
      <ContactPanel organizationId={id} organizationName={organization.data.name} />
      <CrmActivityPanel organizationId={id} />
    </>
  )
}
