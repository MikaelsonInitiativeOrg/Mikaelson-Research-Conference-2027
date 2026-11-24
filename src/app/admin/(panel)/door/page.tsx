import type { Metadata } from "next";
import { Door } from "@/components/admin/door";
import { loadDoor } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Door" };

export default async function DoorPage() {
  return <Door tickets={await loadDoor()} />;
}
