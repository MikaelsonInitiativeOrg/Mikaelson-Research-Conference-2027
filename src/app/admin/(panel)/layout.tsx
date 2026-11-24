import { requireAdmin } from "@/lib/admin/auth";

/**
 * The signed-in admin. Every page, action and download checks the session again itself, because a
 * layout alone does not guard the pages under it.
 */
export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return children;
}
