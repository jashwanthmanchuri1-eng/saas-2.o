import { Spinner } from '../ui/Spinner'

export function LoadingScreen({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-xs">
        <Spinner className="h-4 w-4 text-navy-900" />
        <span>{label}</span>
      </div>
    </div>
  )
}
