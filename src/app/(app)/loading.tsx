export default function Loading() {
  return (
    <div role="status" className="space-y-6 motion-safe:animate-pulse">
      <span className="sr-only">Loading Blue Date</span>
      <div className="h-9 w-48 rounded-xl bg-line" />
      <div className="h-4 w-2/3 rounded-lg bg-line" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-80 rounded-3xl bg-white" />
        ))}
      </div>
    </div>
  );
}
