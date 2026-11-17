import type { Metadata } from "next";
import Link from "next/link";
import { Badge, PageTitle, fmtDate } from "@/components/admin/ui";
import { SUBMISSION_STATUSES, TICKET_STATUSES, overview, statusLabel } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Overview" };

function Stat({ label, value, href, children }: { label: string; value: number; href: string; children?: React.ReactNode }) {
  return (
    <Link href={href} className="block rounded-2xl border border-teal/15 bg-paper p-5 transition-colors duration-150 hover:border-teal">
      <p className="text-[0.95rem] font-semibold text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-[2.5rem] leading-none font-bold text-teal">{value.toLocaleString("en")}</p>
      {children && <div className="mt-3 text-[0.95rem] text-ink-muted">{children}</div>}
    </Link>
  );
}

function Section({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-[1.5rem] font-bold text-teal">{title}</h2>
        {href && <Link href={href} className="text-[0.95rem] font-semibold text-lagoon underline underline-offset-4">See all</Link>}
      </div>
      <div className="mt-3 divide-y divide-teal/10 rounded-2xl border border-teal/15 bg-paper">{children}</div>
    </section>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="px-5 py-6 text-ink-muted">{children}</p>;

export default async function OverviewPage() {
  const o = await overview();
  const paperBreakdown = SUBMISSION_STATUSES.map((s) => `${o.papers.byStatus[s.id] ?? 0} ${s.label.toLowerCase()}`).join(", ");

  return (
    <>
      <PageTitle title="Overview">Everything people have sent through the site, newest first.</PageTitle>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Papers submitted" value={o.papers.total} href="/admin/papers">{paperBreakdown}</Stat>
        <Stat label="Ticket orders" value={o.tickets.orders} href="/admin/tickets">{o.tickets.paid} paid. Cancelled orders are not counted.</Stat>
        <Stat label="People with tickets" value={o.tickets.people} href="/admin/tickets">{o.tickets.checked_in} checked in at the door</Stat>
        <Stat label="Interest list" value={o.interest} href="/admin/interest">Waiting to hear the dates and venue</Stat>
      </div>

      <div className="grid gap-x-8 lg:grid-cols-2">
        <Section title="Latest papers" href="/admin/papers">
          {o.latestPapers.length ? (
            o.latestPapers.map((p) => (
              <Link key={p.reference} href={`/admin/papers/${p.reference}`} className="block px-5 py-3.5 hover:bg-parchment-soft">
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0 font-semibold text-teal">{p.title}</span>
                  <Badge tone={p.status}>{statusLabel(SUBMISSION_STATUSES, p.status)}</Badge>
                </span>
                <span className="mt-0.5 block text-[0.95rem] text-ink-muted">{p.name}, {fmtDate(p.created_at)}</span>
              </Link>
            ))
          ) : (
            <Empty>No papers yet.</Empty>
          )}
        </Section>

        <Section title="Latest tickets" href="/admin/tickets">
          {o.latestTickets.length ? (
            o.latestTickets.map((t) => (
              <Link key={t.reference} href={`/admin/tickets/${t.reference}`} className="block px-5 py-3.5 hover:bg-parchment-soft">
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0 font-semibold text-teal">{t.name} <span className="font-normal text-ink-muted">× {t.quantity}</span></span>
                  <Badge tone={t.status}>{statusLabel(TICKET_STATUSES, t.status)}</Badge>
                </span>
                <span className="mt-0.5 block text-[0.95rem] text-ink-muted">{t.reference}, {fmtDate(t.created_at)}</span>
              </Link>
            ))
          ) : (
            <Empty>No tickets yet.</Empty>
          )}
        </Section>
      </div>

      <Section title="Recent admin activity" href="/admin/activity">
        {o.log.length ? (
          o.log.map((l, i) => (
            <p key={i} className="px-5 py-3 text-[0.95rem]">
              <span className="font-semibold text-ink">{l.action}</span>
              {l.reference && <span className="text-teal"> {l.reference}</span>}
              <span className="text-ink-muted"> by {l.email}, {fmtDate(l.at)}{l.detail && `. ${l.detail}`}</span>
            </p>
          ))
        ) : (
          <Empty>No changes made yet.</Empty>
        )}
      </Section>
    </>
  );
}
