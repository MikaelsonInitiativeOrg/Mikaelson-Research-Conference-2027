/** Shown the moment the admin is opened, while the records load. */
export default function Loading() {
  return (
    <div className="flex h-dvh bg-ws-bg" aria-busy="true" aria-label="Loading the admin">
      <div className="hidden w-[4.5rem] border-r border-ws-line md:block" />
      <div className="w-full border-r border-ws-line bg-ws-panel p-4 md:w-[23rem] lg:w-[26rem]">
        <div className="h-4 w-24 animate-pulse rounded bg-ws-subtle" />
        <div className="mt-4 h-9 animate-pulse rounded-md bg-ws-subtle" />
        {Array.from({ length: 8 }, (_, n) => (
          <div key={n} className="mt-5 space-y-2">
            <div className="h-3 w-1/3 animate-pulse rounded bg-ws-subtle" />
            <div className="h-4 w-5/6 animate-pulse rounded bg-ws-subtle" />
          </div>
        ))}
      </div>
      <div className="hidden flex-1 bg-ws-panel md:block" />
    </div>
  );
}
