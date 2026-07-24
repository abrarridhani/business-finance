export default function PageLoading() {
  return (
    <main className="min-h-screen p-4 md:p-8 lg:p-10">
      <div className="mx-auto max-w-xl">
        <div className="animate-pulse rounded-3xl border border-slate-200 bg-white p-7">
          <div className="h-4 w-28 rounded bg-slate-200" />
          <div className="mt-4 h-8 w-64 rounded bg-slate-200" />
          <div className="mt-8 space-y-4">
            <div className="h-12 rounded-xl bg-slate-100" />
            <div className="h-12 rounded-xl bg-slate-100" />
            <div className="h-12 rounded-xl bg-slate-100" />
          </div>
        </div>
      </div>
    </main>
  );
}
