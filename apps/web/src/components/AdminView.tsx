"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { InlineSpinner, ListSkeleton } from "./LoadingStates"

export function AdminView() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const organizations = useQuery(trpc.organizations.list.queryOptions())
  const districts = useQuery(trpc.incidentCatalog.districts.queryOptions())
  const [districtName, setDistrictName] = useState<string>("")
  const [districtProvince, setDistrictProvince] = useState<string>("Misiones")
  const [districtDescription, setDistrictDescription] = useState<string>("")
  const [editingDistrictId, setEditingDistrictId] = useState<string | null>(null)
  const [editDistrictName, setEditDistrictName] = useState<string>("")
  const [editDistrictProvince, setEditDistrictProvince] = useState<string>("")
  const [editDistrictDescription, setEditDistrictDescription] = useState<string>("")
  const createDistrict = useMutation(trpc.incidentCatalog.createDistrict.mutationOptions({
    onSuccess: async () => {
      setDistrictName("")
      setDistrictDescription("")
      await queryClient.invalidateQueries({ queryKey: trpc.incidentCatalog.districts.queryKey() })
    },
  }))
  const updateDistrict = useMutation(trpc.incidentCatalog.updateDistrict.mutationOptions({
    onSuccess: async () => {
      setEditingDistrictId(null)
      await queryClient.invalidateQueries({ queryKey: trpc.incidentCatalog.districts.queryKey() })
    },
  }))
  const active = organizations.data?.filter((organization) => organization.status === "ACTIVE").length ?? 0

  function submitDistrict(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    createDistrict.mutate({ name: districtName, province: districtProvince, description: districtDescription.trim() || null })
  }

  function submitDistrictEdit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (!editingDistrictId) return
    updateDistrict.mutate({ id: editingDistrictId, name: editDistrictName, province: editDistrictProvince, description: editDistrictDescription.trim() || null })
  }

  return (
    <>
      <div className="mb-7">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-fern">Configuración central</p>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Administración del sistema</h2>
        <p className="mt-2 text-sm text-ink-muted">Accesos institucionales y perfiles asignados por el super administrador.</p>
      </div>
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold">{organizations.data?.length ?? 0}</p><p className="text-sm text-ink-muted">Organismos registrados</p></div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold">{active}</p><p className="text-sm text-ink-muted">Con acceso activo</p></div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold">{organizations.data?.reduce((sum, organization) => sum + organization._count.users, 0) ?? 0}</p><p className="text-sm text-ink-muted">Usuarios institucionales</p></div>
      </section>
      {organizations.error && <p role="alert" className="mt-5 text-sm text-danger">{organizations.error.message}</p>}
      {organizations.isPending && <div className="mt-5"><ListSkeleton /></div>}
      <div className="mt-7 rounded-2xl border border-line bg-white p-6 shadow-card">
        <h3 className="font-bold">Alta y suspensión de organismos</h3>
        <p className="mt-2 text-sm text-ink-muted">Creá primero la ficha de cliente en el CRM. El perfil, el usuario y la cobertura se configuran antes de activar el acceso institucional.</p>
        <a href="/crm" className="mt-5 inline-block rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white">Abrir CRM</a>
      </div>
      <section className="mt-7 rounded-2xl border border-line bg-white p-6 shadow-card">
        <h3 className="font-bold">Distritos para alertas</h3>
        <p className="mt-2 text-sm text-ink-muted">Cargá los distritos que usarán los reportes y los filtros operativos.</p>
        {districts.error && <p role="alert" className="mt-3 text-sm text-danger">{districts.error.message}</p>}
        <div className="mt-3 grid gap-2 sm:grid-cols-2">{districts.data?.map((district) => <div key={district.id} className="rounded-xl border border-line bg-canvas px-3 py-2 text-sm"><strong>{district.name}</strong> · {district.province}{district.description ? <span className="block text-xs text-ink-muted">{district.description}</span> : null}<button type="button" onClick={() => { setEditingDistrictId(district.id); setEditDistrictName(district.name); setEditDistrictProvince(district.province); setEditDistrictDescription(district.description ?? "") }} className="mt-2 block text-xs font-bold text-pine underline">Editar distrito</button></div>)}{districts.data?.length === 0 && <p className="text-sm text-ink-muted">Todavía no hay distritos.</p>}</div>
        {editingDistrictId && <form data-testid="district-edit-form" onSubmit={submitDistrictEdit} className="mt-4 grid gap-3 rounded-xl border border-line bg-mist/50 p-4 sm:grid-cols-2"><input aria-label="Editar nombre del distrito" required minLength={2} maxLength={120} value={editDistrictName} onChange={(event) => setEditDistrictName(event.target.value)} className="form-input" /><input aria-label="Editar provincia del distrito" required minLength={2} maxLength={100} value={editDistrictProvince} onChange={(event) => setEditDistrictProvince(event.target.value)} className="form-input" /><textarea aria-label="Editar descripción del distrito" maxLength={2000} rows={2} value={editDistrictDescription} onChange={(event) => setEditDistrictDescription(event.target.value)} className="form-input sm:col-span-2" />{updateDistrict.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{updateDistrict.error.message}</p>}<div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={updateDistrict.isPending} className="inline-flex items-center gap-2 rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{updateDistrict.isPending && <InlineSpinner />}Guardar distrito</button><button type="button" onClick={() => setEditingDistrictId(null)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-pine">Cancelar</button></div></form>}
        <form data-testid="district-form" onSubmit={submitDistrict} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input data-testid="district-name" aria-label="Nombre del distrito" required minLength={2} maxLength={120} value={districtName} onChange={(event) => setDistrictName(event.target.value)} className="form-input" />
          <input data-testid="district-province" aria-label="Provincia del distrito" required minLength={2} maxLength={100} value={districtProvince} onChange={(event) => setDistrictProvince(event.target.value)} className="form-input" />
          <textarea data-testid="district-description" aria-label="Descripción del distrito" maxLength={2000} rows={2} value={districtDescription} onChange={(event) => setDistrictDescription(event.target.value)} placeholder="Descripción (opcional)" className="form-input sm:col-span-2" />
          <button type="submit" disabled={createDistrict.isPending} className="inline-flex items-center gap-2 rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start">{createDistrict.isPending && <InlineSpinner />}Agregar distrito</button>
        </form>
        {createDistrict.error && <p role="alert" className="mt-3 text-sm text-danger">{createDistrict.error.message}</p>}
      </section>
    </>
  )
}
