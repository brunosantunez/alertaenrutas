export function InlineSpinner() {
  return <span aria-hidden="true" className="loading-spinner" />
}

export function ListSkeleton() {
  return <div aria-label="Cargando contenido" role="status" className="space-y-3">
    {[0, 1, 2].map((item) => <div key={item} className="rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="loading-skeleton h-3 w-28 rounded" />
      <div className="loading-skeleton mt-4 h-5 w-3/4 rounded" />
      <div className="loading-skeleton mt-3 h-3 w-1/2 rounded" />
    </div>)}
    <span className="sr-only">Cargando lista</span>
  </div>
}

export function DetailSkeleton() {
  return <div aria-label="Cargando detalle" role="status" className="rounded-2xl border border-line bg-white p-6 shadow-card">
    <div className="loading-skeleton h-3 w-36 rounded" />
    <div className="loading-skeleton mt-5 h-7 w-2/3 rounded" />
    <div className="loading-skeleton mt-4 h-3 w-full rounded" />
    <div className="loading-skeleton mt-2 h-3 w-5/6 rounded" />
    <div className="loading-skeleton mt-8 h-16 w-full rounded-xl" />
    <span className="sr-only">Cargando detalle</span>
  </div>
}
