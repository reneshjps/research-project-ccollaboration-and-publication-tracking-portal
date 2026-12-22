export default function LoadingSpinner({ fullScreen = false, label = 'Loading' }) {
  return (
    <div className={`${fullScreen ? 'min-h-screen' : 'py-10'} flex items-center justify-center gap-3 bg-slate-50 text-sm font-medium text-slate-500`}>
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-teal-500" />
      {label}
    </div>
  )
}
