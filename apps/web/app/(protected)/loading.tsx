import { DetailSkeleton, ListSkeleton } from "@/components/LoadingStates"

export default function Loading() {
  return <div className="min-h-screen bg-canvas lg:pl-64">
    <div className="hidden h-screen w-64 bg-pine lg:fixed lg:inset-y-0 lg:left-0 lg:block" />
    <div className="h-20 border-b border-line bg-white" />
    <main className="mx-auto grid max-w-screen-2xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.9fr)] lg:px-8">
      <ListSkeleton />
      <DetailSkeleton />
    </main>
  </div>
}
