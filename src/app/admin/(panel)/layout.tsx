import { AdminNav } from "@/components/admin/nav";
import { WovenBand } from "@/components/pattern";
import { signOut } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/admin/auth";
import { CONFERENCE } from "@/lib/content";

/**
 * The signed-in admin area. This layout shows who is signed in; every page, action and export
 * checks the session again itself, because a layout alone does not guard the pages under it.
 */
export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const email = await requireAdmin();
  return (
    <>
      <header className="on-dark bg-teal text-parchment">
        <WovenBand size={10} />
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4">
          <div>
            <p className="font-display text-xl leading-tight font-bold">Conference admin</p>
            <p className="text-sm text-parchment/75">{CONFERENCE.shortName}</p>
          </div>
          <form action={signOut} className="flex items-center gap-3 text-sm">
            <span className="max-w-[16rem] truncate text-parchment/80" title={email}>{email}</span>
            <button className="min-h-11 rounded-full border border-parchment/35 px-4 font-semibold hover:border-parchment">Sign out</button>
          </form>
        </div>
        <AdminNav />
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 md:py-10">
        {children}
      </main>
    </>
  );
}
