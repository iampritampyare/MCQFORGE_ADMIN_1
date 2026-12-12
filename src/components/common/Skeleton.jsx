export function Skeleton({ className = "h-4 w-full" }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/75 ${className}`} />;
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
  return (
    <div className="divide-y divide-slate-100">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="px-5 py-3.5 flex items-center gap-4">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <Skeleton
              key={cIdx}
              className={`h-4 ${cIdx === 0 ? "w-12" : cIdx === cols - 1 ? "w-24 ml-auto" : "flex-1"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
