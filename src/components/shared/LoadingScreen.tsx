import { BrandLogo } from './BrandLogo'

export function LoadingScreen({
  label = 'Loading workspace...',
}: {
  label?: string
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="relative min-h-screen w-full overflow-x-clip text-neu-text lg:flex"
      style={{ background: 'var(--neu-canvas)' }}
    >
      <span className="sr-only">{label}</span>

      {/* Desktop / Laptop Skeleton Sidebar */}
      <aside
        aria-hidden="true"
        className="hidden lg:block lg:w-56 lg:shrink-0 xl:w-64"
      >
        <div className="sticky top-0 flex h-screen flex-col bg-neu-base/95 px-3 py-4 shadow-[6px_0_20px_var(--neu-dark)]">
          <div className="mb-4 flex h-12 items-center px-1">
            <BrandLogo variant="wordmark" size="sm" animate="none" />
          </div>

          <div className="inset mb-4 space-y-2 !p-3">
            <div className="flex items-center justify-between">
              <div className="neu-skeleton h-2.5 w-16" />
              <div className="neu-skeleton h-4 w-12 !rounded-full" />
            </div>
            <div className="neu-skeleton h-8 w-full !rounded-xl" />
          </div>

          <div className="flex-1 space-y-2.5 px-0.5 py-1">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className="neu-skeleton h-9 w-full !rounded-full"
              />
            ))}
          </div>

          <div className="mt-4 space-y-2.5 pt-2">
            <div className="inset space-y-1.5 !p-3">
              <div className="neu-skeleton h-3 w-28" />
              <div className="neu-skeleton h-2.5 w-36" />
            </div>
            <div className="flex items-center gap-2">
              <div className="neu-skeleton h-10 flex-1 !rounded-full" />
              <div className="neu-skeleton h-10 w-10 !rounded-full" />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <div aria-hidden="true" className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-neu-base/80 px-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo
              variant="icon"
              size="sm"
              animate="none"
              className="lg:hidden"
            />
            <div className="neu-skeleton h-10 w-20 !rounded-full lg:hidden" />
            <div className="neu-skeleton h-3.5 w-32 sm:w-44" />
          </div>
          <div className="flex items-center gap-2">
            <div className="neu-skeleton h-10 w-10 !rounded-full" />
            <div className="neu-skeleton h-10 w-10 !rounded-full" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-3.5 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {/* Page header skeleton */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="neu-skeleton h-7 w-56 sm:w-72" />
              <div className="neu-skeleton h-3.5 w-44 sm:w-64" />
            </div>
            <div className="flex flex-wrap gap-2.5">
              <div className="neu-skeleton h-10 w-32 !rounded-full" />
              <div className="neu-skeleton h-10 w-36 !rounded-full" />
            </div>
          </div>

          {/* 4-column metric cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((card) => (
              <div
                key={card}
                className="card flex items-center justify-between !p-5"
              >
                <div className="space-y-2.5">
                  <div className="neu-skeleton h-3 w-24" />
                  <div className="neu-skeleton h-7 w-12" />
                </div>
                <div className="neu-skeleton h-11 w-11 !rounded-2xl" />
              </div>
            ))}
          </div>

          {/* Main readiness card */}
          <div className="card space-y-4 !p-5 sm:!p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2">
                <div className="neu-skeleton h-4 w-48" />
                <div className="neu-skeleton h-3 w-64 max-w-full" />
              </div>
              <div className="neu-skeleton h-9 w-28 !rounded-full" />
            </div>
            <div className="neu-skeleton h-2.5 w-full !rounded-full" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[0, 1, 2].map((row) => (
                <div key={row} className="inset space-y-2 !p-4">
                  <div className="neu-skeleton h-3.5 w-28" />
                  <div className="neu-skeleton h-3 w-36" />
                </div>
              ))}
            </div>
          </div>

          {/* Bottom 2-column cards */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {[0, 1].map((panel) => (
              <div key={panel} className="card space-y-3 !p-5">
                <div className="neu-skeleton h-4 w-40" />
                <div className="space-y-2.5">
                  <div className="neu-skeleton h-14 w-full !rounded-2xl" />
                  <div className="neu-skeleton h-14 w-full !rounded-2xl" />
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  )
}
