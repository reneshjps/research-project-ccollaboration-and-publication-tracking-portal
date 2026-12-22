import { FlaskConical } from 'lucide-react'

export default function BrandMark({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500 text-white shadow-lg shadow-teal-500/20">
        <FlaskConical size={21} strokeWidth={2.3} />
      </div>
      {!compact && (
        <div>
          <p className="font-display text-base font-bold tracking-tight text-white">ResearchHub</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Academic collaboration</p>
        </div>
      )}
    </div>
  )
}
