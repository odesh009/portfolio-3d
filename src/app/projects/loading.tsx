export default function ProjectsLoading() {
  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      <div className="dossier-container">
        <div className="pb-10 border-b border-[var(--line)]">
          <div className="h-3 w-24 bg-[var(--surface-2)] animate-pulse" />
          <div className="mt-4 h-12 w-3/4 max-w-xl bg-[var(--surface-2)] animate-pulse" />
          <div className="mt-5 h-5 w-2/3 max-w-lg bg-[var(--surface-2)] animate-pulse" />
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-12">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="md:col-span-6 border-t border-[var(--line)] pt-5">
              <div className="h-3 w-28 bg-[var(--surface-2)] animate-pulse" />
              <div className="mt-4 aspect-[16/10] w-full bg-[var(--surface)] border border-[var(--line)] animate-pulse" />
              <div className="mt-5 h-6 w-48 bg-[var(--surface-2)] animate-pulse" />
              <div className="mt-2 h-4 w-full bg-[var(--surface-2)] animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
