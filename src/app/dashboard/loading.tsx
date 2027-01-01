export default function Loading() {
  return (
    <div className="container-hh min-h-[calc(100dvh-4rem)] py-10" role="status" aria-busy="true" aria-label="Loading dashboard">
      <div className="skeleton h-8 w-56 max-w-full" aria-hidden="true" />
      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-hidden="true">
        {[0,1,2,3].map(i => <div key={i} className="hh-glass-card rounded-[var(--radius-lg)] p-5"><div className="skeleton h-8 w-16" /><div className="skeleton mt-3 h-4 w-24" /></div>)}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-2" aria-hidden="true">
        {[0,1,2,3].map(i => <div key={i} className="hh-glass-card rounded-[var(--radius-lg)] p-5"><div className="skeleton h-5 w-3/5" /><div className="skeleton mt-3 h-4 w-2/5" /><div className="skeleton mt-4 h-6 w-40 rounded-full" /></div>)}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
