import type { ReactNode } from "react";

/** The small centred card the sign-in screens sit in. */
export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main id="main" className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-ws-accent text-xs font-semibold text-ws-on-accent" aria-hidden="true">RC</span>
          <span className="text-sm font-medium text-ws-muted">Research Conference 2027</span>
        </div>
        <div className="rounded-xl border border-ws-line bg-ws-panel p-6 shadow-[0_1px_3px_rgb(0_0_0/0.05)]">
          <h1 className="text-lg font-semibold tracking-[-0.01em] text-ws-text">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
