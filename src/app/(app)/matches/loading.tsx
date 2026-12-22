export default function LoadingMessages() {
  return (
    <div role="status" aria-label="Loading conversations" className="rounded-3xl border border-line bg-white p-6">
      <div className="max-w-sm space-y-6 motion-safe:animate-pulse">
        <div className="h-7 w-36 rounded-full bg-line" />
        {[1, 2, 3].map((row) => (
          <div key={row} className="flex items-center gap-4">
            <div className="size-12 rounded-full bg-line" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/2 rounded-full bg-line" />
              <div className="h-3 w-4/5 rounded-full bg-mist" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
