"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  categoryLabels,
  organizationCategories,
  operationalProfiles,
  profileLabels,
  type OperationalProfile,
  type OrganizationCategory,
} from "@alerta/shared"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { ContactPanel } from "./ContactPanel"
import { Field } from "./Field"

type OrganizationDetailsProps = {
  id: string
  name: string
  category: OrganizationCategory
  profile: OperationalProfile
}

type UserForm = { name: string; email: string; password: string }
const emptyUserForm: UserForm = { name: "", email: "", password: "" }

export function OrganizationDetails({ id, name, category, profile }: OrganizationDetailsProps) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const organization = useQuery(trpc.organizations.get.queryOptions({ id }))
  const [editName, setEditName] = useState<string>(name)
  const [editCategory, setEditCategory] = useState<OrganizationCategory>(category)
  const [editProfile, setEditProfile] = useState<OperationalProfile>(profile)
  const [userForm, setUserForm] = useState<UserForm>(emptyUserForm)
  const [feedback, setFeedback] = useState<string>("")

  async function refreshOrganization(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: trpc.organizations.get.queryKey({ id }) })
    await queryClient.invalidateQueries({ queryKey: trpc.organizations.list.queryKey() })
  }

  const updateOrganization = useMutation(
    trpc.organizations.update.mutationOptions({
      onSuccess: async () => {
        setFeedback("Datos y perfil del organismo actualizados.")
        await refreshOrganization()
      },
    }),
  )
  const createUser = useMutation(
    trpc.users.create.mutationOptions({
      onSuccess: async () => {
        setUserForm(emptyUserForm)
        setFeedback("Usuario agregado al organismo.")
        await refreshOrganization()
      },
    }),
  )

  function submitEdit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    updateOrganization.mutate({ id, name: editName, category: editCategory, profile: editProfile })
  }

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

  return (
    <>
      <section className="mt-7 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-fern">Ficha institucional</p>
        <h3 className="mt-2 text-xl font-bold">{organization.data?.name ?? name}</h3>
        {feedback && <p role="status" className="mt-4 text-sm font-semibold text-success">{feedback}</p>}
        <form onSubmit={submitEdit} className="mt-5 grid gap-4 border-t border-line pt-5 md:grid-cols-3">
          <Field label="Nombre" id="edit-organization-name">
            <input id="edit-organization-name" data-testid="edit-organization-name" required minLength={2} maxLength={160} value={editName} onChange={(event) => setEditName(event.target.value)} className="form-input" />
          </Field>
          <Field label="Tipo de organismo" id="edit-organization-category">
            <select id="edit-organization-category" value={editCategory} onChange={(event) => setEditCategory(event.target.value as OrganizationCategory)} className="form-input">
              {organizationCategories.map((option) => <option key={option} value={option}>{categoryLabels[option]}</option>)}
            </select>
          </Field>
          <Field label="Perfil de interfaz" id="edit-organization-profile">
            <select id="edit-organization-profile" data-testid="edit-organization-profile" value={editProfile} onChange={(event) => setEditProfile(event.target.value as OperationalProfile)} className="form-input">
              {operationalProfiles.map((option) => <option key={option} value={option}>{profileLabels[option]}</option>)}
            </select>
          </Field>
          {updateOrganization.error && <p role="alert" className="text-sm text-danger md:col-span-3">{updateOrganization.error.message}</p>}
          <button type="submit" disabled={updateOrganization.isPending} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 md:col-span-3 md:justify-self-start">Guardar organismo</button>
        </form>

        <div className="mt-7 border-t border-line pt-5">
          <h4 className="font-bold">Usuarios con acceso</h4>
          <p className="mt-1 text-sm text-ink-muted">Todos utilizan el perfil asignado al organismo.</p>
          {organization.isPending && <p className="mt-4 text-sm">Cargando usuarios...</p>}
          {organization.error && <p role="alert" className="mt-4 text-sm text-danger">{organization.error.message}</p>}
          <div className="mt-4 divide-y divide-line">
            {organization.data?.users.map((user) => <div key={user.id} className="flex justify-between gap-3 py-3 text-sm"><span><strong>{user.name}</strong><span className="ml-2 text-ink-muted">{user.email}</span></span><span className="text-ink-faint">{user.active ? "Activo" : "Inactivo"}</span></div>)}
          </div>
          <form onSubmit={submitUser} className="mt-5 grid gap-3 border-t border-line pt-5 md:grid-cols-3">
            <Field label="Nombre" id="new-user-name"><input id="new-user-name" data-testid="new-user-name" required minLength={2} maxLength={160} value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} className="form-input" /></Field>
            <Field label="Email" id="new-user-email"><input id="new-user-email" data-testid="new-user-email" type="email" required value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} className="form-input" /></Field>
            <Field label="Contraseña inicial" id="new-user-password"><input id="new-user-password" data-testid="new-user-password" type="password" autoComplete="new-password" required minLength={12} value={userForm.password} onChange={(event) => setUserForm({ ...userForm, password: event.target.value })} className="form-input" /></Field>
            {createUser.error && <p role="alert" className="text-sm text-danger md:col-span-3">{createUser.error.message}</p>}
            <button data-testid="save-user" type="submit" disabled={createUser.isPending} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 md:col-span-3 md:justify-self-start">Agregar usuario</button>
          </form>
        </div>
      </section>
      <ContactPanel organizationId={id} organizationName={organization.data?.name ?? name} />
    </>
  )
}
