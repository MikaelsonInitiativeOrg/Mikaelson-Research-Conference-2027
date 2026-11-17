import { Sidebar } from "@/components/admin/sidebar";
import { requireAdmin } from "@/lib/admin/auth";
import { navCounts } from "@/lib/admin/data";

/**
 * The signed-in workspace. This layout shows who is signed in; every page, action and export
 * checks the session again itself, because a layout alone does not guard the pages under it.
 */
export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const email = await requireAdmin();
  const counts = await navCounts();
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar counts={counts} email={email} />
      <main id="main" className="min-w-0 flex-1 bg-ws-panel lg:border-l-0">
        {children}
      </main>
    </div>
  );
}
