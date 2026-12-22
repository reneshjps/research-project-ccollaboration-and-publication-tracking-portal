import { AlertCircle, Inbox } from 'lucide-react'

export function EmptyState({ title = 'Nothing here yet', description = 'New activity will appear here when it is available.' }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <Inbox className="mx-auto mb-3 text-slate-300" size={30} />
      <h3 className="font-display text-base font-semibold text-slate-800">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{description}</p>
    </div>
  )
}

export function ErrorState({ message = 'Something went wrong. Please try again.' }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
      <AlertCircle size={20} />
      <span>{message}</span>
    </div>
  )
}
