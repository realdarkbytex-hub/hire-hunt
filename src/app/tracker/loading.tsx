export default function Loading() {
  return (
    <div className="container-hh min-h-[calc(100dvh-4rem)] py-10" role="status" aria-busy="true" aria-label="Loading tracker">
      <div className="skeleton h-8 w-64 max-w-full" aria-hidden="true" />
      <div className="skeleton mt-4 h-11 w-full rounded-full" aria-hidden="true" />
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-hidden="true">
        {[0,1,2,3,4].map(i => <div key={i} className="hh-glass-card min-h-[220px] rounded-[var(--radius-lg)] p-4"><div className="skeleton h-5 w-24" /><div className="skeleton mt-4 h-20 w-full" /></div>)}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
