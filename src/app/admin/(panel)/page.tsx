import type { Metadata } from "next";
import { Workspace } from "@/components/admin/workspace";
import { requireAdmin } from "@/lib/admin/auth";
import { loadWorkspace } from "@/lib/admin/data";
import { blobEnabled } from "@/lib/papers";

export const metadata: Metadata = { title: "Workspace" };

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const [email, data, { s, id }] = await Promise.all([requireAdmin(), loadWorkspace(), searchParams]);
  return (
    <Workspace
      data={data}
      email={email}
      uploadsOn={blobEnabled()}
      initial={{ s: typeof s === "string" ? s : undefined, id: typeof id === "string" ? id : undefined }}
    />
  );
}
