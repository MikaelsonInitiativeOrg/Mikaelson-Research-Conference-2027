import type { Metadata } from "next";
import { Team } from "@/components/admin/team";
import { ADMIN_ROLES } from "@/lib/admin/auth";
import { loadTeam } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Team access" };

export default async function TeamPage() {
  const { me, members } = await loadTeam();
  return <Team me={me} members={members} roles={ADMIN_ROLES.map(({ id, label, hint }) => ({ id, label, hint }))} />;
}
