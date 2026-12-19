import { Spinner } from '../ui/Spinner'

export function LoadingScreen({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4"
      style={{ background: 'var(--neu-canvas)' }}
    >
      <div className="card flex items-center gap-2.5 !rounded-2xl !px-5 !py-3.5 text-sm font-medium text-neu-heading">
        <Spinner className="h-4 w-4 text-neu-accent" />
        <span>{label}</span>
      </div>
    </div>
  )
}
