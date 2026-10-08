import type { ReactNode } from "react"

export function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return <div><label htmlFor={id} className="mb-2 block text-sm font-bold text-ink">{label}</label>{children}</div>
}
