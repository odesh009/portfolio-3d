export default function BlogLoading() {
  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      <div className="dossier-container">
        <div className="pb-10 border-b border-[var(--line)]">
          <div className="h-3 w-24 bg-[var(--surface-2)] animate-pulse" />
          <div className="mt-4 h-12 w-2/3 max-w-lg bg-[var(--surface-2)] animate-pulse" />
          <div className="mt-5 h-5 w-1/2 max-w-md bg-[var(--surface-2)] animate-pulse" />
        </div>

        <div className="py-12 border-b border-[var(--line)] grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <div className="aspect-[16/10] w-full bg-[var(--surface)] border border-[var(--line)] animate-pulse" />
            <div className="mt-6 h-8 w-5/6 bg-[var(--surface-2)] animate-pulse" />
          </div>
          <div className="lg:col-span-5 space-y-3">
            <div className="h-3 w-28 bg-[var(--surface-2)] animate-pulse" />
            <div className="h-4 w-full bg-[var(--surface-2)] animate-pulse" />
            <div className="h-4 w-4/5 bg-[var(--surface-2)] animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
