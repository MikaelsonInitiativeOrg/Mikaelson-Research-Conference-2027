"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType, type SVGProps } from "react";
import { signOut } from "@/app/admin/actions";
import { ActivityIcon, CloseIcon, HandIcon, HomeIcon, LogOutIcon, MailIcon, MenuIcon, PaperIcon, TicketIcon } from "@/components/admin/icons";

type Counts = { papers: number; tickets: number; interest: number; volunteers: number };
type Item = { href: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>>; count?: keyof Counts };

const ITEMS: Item[] = [
  { href: "/admin", label: "Overview", icon: HomeIcon },
  { href: "/admin/papers", label: "Papers", icon: PaperIcon, count: "papers" },
  { href: "/admin/tickets", label: "Tickets", icon: TicketIcon, count: "tickets" },
  { href: "/admin/volunteers", label: "Volunteers", icon: HandIcon, count: "volunteers" },
  { href: "/admin/interest", label: "Interest list", icon: MailIcon, count: "interest" },
  { href: "/admin/activity", label: "Activity", icon: ActivityIcon },
];

function Mark() {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-ws-accent text-[11px] font-semibold tracking-tight text-white" aria-hidden="true">
      RC
    </span>
  );
}

function Nav({ counts, email, onNavigate }: { counts: Counts; email: string; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2.5 px-4">
        <Mark />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-ws-text">Research Conference</p>
          <p className="text-xs text-ws-muted">2027 admin</p>
        </div>
      </div>

      <nav aria-label="Admin" className="flex-1 px-2 py-2">
        <ul className="grid gap-0.5">
          {ITEMS.map(({ href, label, icon: Icon, count }) => {
            const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-8 items-center gap-2.5 rounded-md px-2.5 text-sm transition-colors duration-100 ${
                    active ? "bg-ws-panel font-medium text-ws-text shadow-[0_0_0_1px_var(--color-ws-line),0_1px_2px_rgb(0_0_0/0.04)]" : "text-ws-muted hover:bg-ws-subtle hover:text-ws-text"
                  }`}
                >
                  <Icon className={active ? "text-ws-accent" : ""} />
                  <span className="flex-1">{label}</span>
                  {count && <span className="text-xs tabular-nums text-ws-muted">{counts[count]}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-ws-line p-2">
        <div className="flex items-center gap-2 rounded-md px-2.5 py-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ws-subtle text-[11px] font-semibold text-ws-text uppercase" aria-hidden="true">
            {email[0]}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm text-ws-text" title={email}>{email}</span>
        </div>
        <form action={signOut}>
          <button className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-sm text-ws-muted transition-colors duration-100 hover:bg-ws-subtle hover:text-ws-text">
            <LogOutIcon /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

/** The workspace sidebar: fixed on wide screens, a drawer behind a menu button on phones. */
export function Sidebar({ counts, email }: { counts: Counts; email: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-ws-line bg-ws-bg lg:block">
        <Nav counts={counts} email={email} />
      </aside>

      <div className="flex h-12 items-center gap-2.5 border-b border-ws-line bg-ws-panel px-3 lg:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu" aria-expanded={open} aria-controls="admin-drawer"
          className="grid size-9 place-items-center rounded-md text-ws-text hover:bg-ws-subtle"
        >
          <MenuIcon className="size-[18px]" />
        </button>
        <Mark />
        <span className="truncate text-sm font-semibold text-ws-text">Research Conference 2027</span>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu" id="admin-drawer">
          <button className="absolute inset-0 bg-black/25" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-ws-line bg-ws-bg shadow-xl">
            <button
              onClick={() => setOpen(false)} aria-label="Close menu"
              className="absolute top-2.5 right-2.5 grid size-9 place-items-center rounded-md text-ws-muted hover:bg-ws-subtle"
            >
              <CloseIcon className="size-[18px]" />
            </button>
            <Nav counts={counts} email={email} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
