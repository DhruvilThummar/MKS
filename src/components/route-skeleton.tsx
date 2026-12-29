export function CatalogRouteSkeleton({ detail = false }: { detail?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-[1380px] animate-pulse px-4 py-10 sm:px-6 sm:py-16 lg:px-10 lg:py-20"
    >
      <div className="h-12 w-2/3 max-w-lg bg-surface-alt" />
      {detail ? (
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.12fr_.88fr]">
          <div className="aspect-[4/5] bg-surface-alt" />
          <div className="space-y-5 lg:pt-8">
            <div className="h-4 w-24 bg-surface-alt" />
            <div className="h-12 w-3/4 bg-surface-alt" />
            <div className="h-24 bg-surface-alt" />
            <div className="h-12 bg-surface-alt" />
          </div>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="aspect-[4/5] bg-surface-alt" />
          ))}
        </div>
      )}
    </div>
  );
}
