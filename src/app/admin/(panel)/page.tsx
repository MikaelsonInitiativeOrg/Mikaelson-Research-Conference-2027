import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageBar, PageBody, Panel, Status, fmtShort } from "@/components/admin/ui";
import { SUBMISSION_STATUSES, TICKET_STATUSES, overview, statusLabel } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Overview" };

function Stat({ label, value, href, note }: { label: string; value: number; href: string; note: ReactNode }) {
  return (
    <Link href={href} className="group rounded-lg border border-ws-line bg-ws-panel p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)] transition-colors duration-100 hover:border-ws-line-strong">
      <p className="text-sm text-ws-muted">{label}</p>
      <p className="mt-1.5 text-[1.75rem] leading-none font-semibold tracking-[-0.02em] tabular-nums text-ws-text">{value.toLocaleString("en")}</p>
      <p className="mt-2 text-xs text-ws-muted">{note}</p>
    </Link>
  );
}

const SeeAll = ({ href }: { href: string }) => (
  <Link href={href} className="text-xs font-medium text-ws-muted hover:text-ws-text">View all</Link>
);

const Empty = ({ children }: { children: ReactNode }) => <p className="px-4 py-8 text-center text-sm text-ws-muted">{children}</p>;

export default async function OverviewPage() {
  const o = await overview();
  const waiting = (o.papers.byStatus.received ?? 0) + (o.papers.byStatus.under_review ?? 0);

  return (
    <>
      <PageBar crumbs={[{ label: "Overview" }]} />
      <PageBody>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Papers" value={o.papers.total} href="/admin/papers" note={`${waiting} waiting for a decision`} />
          <Stat label="Accepted papers" value={o.papers.byStatus.accepted ?? 0} href="/admin/papers?status=accepted" note={`${o.papers.byStatus.declined ?? 0} declined`} />
          <Stat label="People with tickets" value={o.tickets.people} href="/admin/tickets" note={`${o.tickets.orders} orders, ${o.tickets.checked_in} checked in`} />
          <Stat label="Interest list" value={o.interest} href="/admin/interest" note="Waiting to hear the dates" />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Panel title="Latest papers" action={<SeeAll href="/admin/papers" />}>
            {o.latestPapers.length ? (
              <ul className="divide-y divide-ws-line">
                {o.latestPapers.map((p) => (
                  <li key={p.reference}>
                    <Link href={`/admin/papers/${p.reference}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-100 hover:bg-ws-subtle/70">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ws-text">{p.title}</span>
                        <span className="block truncate text-xs text-ws-muted">{p.name}, {fmtShort(p.created_at)}</span>
                      </span>
                      <Status tone={p.status}>{statusLabel(SUBMISSION_STATUSES, p.status)}</Status>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No papers yet.</Empty>
            )}
          </Panel>

          <Panel title="Latest tickets" action={<SeeAll href="/admin/tickets" />}>
            {o.latestTickets.length ? (
              <ul className="divide-y divide-ws-line">
                {o.latestTickets.map((t) => (
                  <li key={t.reference}>
                    <Link href={`/admin/tickets/${t.reference}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-100 hover:bg-ws-subtle/70">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ws-text">{t.name} <span className="font-normal text-ws-muted">× {t.quantity}</span></span>
                        <span className="block truncate text-xs text-ws-muted">{t.reference}, {fmtShort(t.created_at)}</span>
                      </span>
                      <Status tone={t.status}>{statusLabel(TICKET_STATUSES, t.status)}</Status>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No tickets yet.</Empty>
            )}
          </Panel>
        </div>

        <Panel title="Recent activity" className="mt-4" action={<SeeAll href="/admin/activity" />}>
          {o.log.length ? (
            <ul className="divide-y divide-ws-line">
              {o.log.map((l, i) => (
                <li key={i} className="flex items-baseline gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="text-ws-text">{l.action}</span>
                    {l.reference && <span className="text-ws-muted"> {l.reference}</span>}
                    <span className="block truncate text-xs text-ws-muted">{l.email}{l.detail && `. ${l.detail}`}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-ws-muted">{fmtShort(l.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No changes made yet.</Empty>
          )}
        </Panel>
      </PageBody>
    </>
  );
}
