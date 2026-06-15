export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="mb-6">
        <div className="mb-2 h-3 w-24 rounded bg-ivory-300" />
        <div className="h-8 w-64 rounded bg-ivory-300" />
        <div className="mt-2 h-4 w-96 rounded bg-ivory-200" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl border border-ivory-300/70 bg-white p-5">
            <div className="h-3 w-20 rounded bg-ivory-200" />
            <div className="mt-4 h-8 w-16 rounded bg-ivory-300" />
          </div>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="h-80 rounded-2xl border border-ivory-300/70 bg-white lg:col-span-2" />
        <div className="h-80 rounded-2xl border border-ivory-300/70 bg-white" />
      </div>
    </div>
  );
}
