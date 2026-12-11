export default function BlogPostLoading() {
  return (
    <div className="min-h-screen bg-[var(--ground)] text-[var(--ink)] pt-[88px] pb-20">
      <article className="max-w-[68ch] mx-auto px-5 sm:px-6">
        <div className="mb-8 h-3 w-24 bg-[var(--surface-2)] animate-pulse" />
        <header className="pb-8 border-b border-[var(--line)] space-y-4">
          <div className="h-3 w-20 bg-[var(--surface-2)] animate-pulse" />
          <div className="h-10 w-full bg-[var(--surface-2)] animate-pulse" />
          <div className="h-10 w-3/4 bg-[var(--surface-2)] animate-pulse" />
        </header>
        <div className="mt-10 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-4 w-full bg-[var(--surface-2)] animate-pulse" />
          ))}
        </div>
      </article>
    </div>
  );
}
