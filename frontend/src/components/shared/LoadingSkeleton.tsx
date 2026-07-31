export const LoadingSkeleton = ({ rows = 4 }: { rows?: number }) => (
  <div className="flex flex-col gap-3 animate-pulse">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="bg-neutral-800 rounded-xl h-12 w-full" />
    ))}
  </div>
);