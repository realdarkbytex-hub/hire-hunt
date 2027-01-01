export default function Loading() {
  return (
    <div className="container-hh min-h-[calc(100dvh-4rem)] py-10" role="status" aria-busy="true" aria-label="Loading resume">
      <div className="skeleton h-8 w-56 max-w-full" aria-hidden="true" />
      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.2fr_300px]" aria-hidden="true">
        {[0,1,2].map(i => <div key={i} className="hh-glass-card min-h-[320px] rounded-[var(--radius-lg)] p-5"><div className="skeleton h-5 w-32" /><div className="skeleton mt-4 h-4 w-full" /><div className="skeleton mt-3 h-4 w-4/5" /><div className="skeleton mt-3 h-4 w-3/5" /></div>)}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
