export default function Loading() {
  return (
    <div className="container-hh py-10" role="status" aria-busy="true" aria-label="Loading share text">
      <div className="skeleton h-9 w-72 max-w-full" aria-hidden="true" />
      <div className="skeleton mt-3 h-4 w-96 max-w-full" aria-hidden="true" />
      <div className="skeleton mt-8 h-64 w-full rounded-[16px]" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
