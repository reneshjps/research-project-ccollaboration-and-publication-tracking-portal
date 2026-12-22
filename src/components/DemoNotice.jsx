import { Info } from 'lucide-react'

export default function DemoNotice({ children = 'This is a Phase 1 interface. Supabase authentication will be connected in Phase 2.' }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-800">
      <Info className="mt-0.5 shrink-0" size={17} />
      <span>{children}</span>
    </div>
  )
}
