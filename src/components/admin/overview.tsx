"use client";

import Link from "next/link";
import type { Workspace as Data } from "@/lib/admin/data";
import { VOLUNTEER_STATUSES } from "@/lib/admin/statuses";
import { CAPACITIES, TRACKS, VOLUNTEER_ROLES } from "@/lib/content";

/**
 * The admin's front page: the conference at a glance. Where abstracts come from, which tracks and
 * callings they reach, and where they sit in review. Every chart opens the papers it counts.
 */

type Paper = Data["papers"][number];

export type Stage = "screen" | "assign" | "review" | "track" | "director" | "revision" | "accepted" | "declined";
export const STAGES: { id: Stage; label: string }[] = [
  { id: "screen", label: "To screen" },
  { id: "assign", label: "Needs reviewers" },
  { id: "review", label: "In review" },
  { id: "track", label: "With the track" },
  { id: "director", label: "With the Director" },
  { id: "revision", label: "Revision requested" },
  { id: "accepted", label: "Accepted" },
  { id: "declined", label: "Declined" },
];

/** Where a paper stands in the review workflow. */
export function stageOf(p: Paper): Stage {
  if (p.status === "accepted") return "accepted";
  if (p.status === "declined") return "declined";
  if (p.status === "revision") return "revision";
  if (p.screening === "pending") return "screen";
  if (p.screening === "ineligible") return "director";
  if (p.reviews.length < 2) return "assign";
  if (p.reviews.some((r) => r.status !== "completed")) return "review";
  if (!p.recommendation) return "track";
  return "director";
}

/** A colour per track that reads on the dark ground, used in charts only. */
export const TRACK_HUE: Record<string, string> = {
  history: "#f59e0b", society: "#60a5fa", arts: "#f472b6", religion: "#a78bfa",
  stem: "#2dd4bf", health: "#4ade80", engineering: "#818cf8", law: "#fb923c",
};

/** A slice opened from a chart: papers by country, track, category or stage, or volunteers by area or status. */
export type Scope = { kind: "country" | "track" | "category" | "stage" | "role" | "vstatus"; value: string; label: string };

// Africa, roughly, as longitude and latitude, and a point inside each country for its dot.
const AFRICA = [[-6,36],[-1,35.6],[3,36.8],[10,37.3],[11,33.5],[15,32.2],[20,31.2],[25,31.7],[32,31.3],[34,28],[36,22],[38,18],[43,12.6],[51,11.8],[49,8],[46,2],[41,-2],[40,-6],[39.6,-10],[40.6,-15],[37,-18],[35.4,-22],[33,-26],[32.6,-29],[28,-33],[22,-34.6],[18.4,-34.1],[17.5,-30],[15,-27],[11.8,-17],[13,-12],[12,-5],[9,-1],[9.6,4],[5,6],[-1,5],[-5,5],[-8,4.4],[-12,7.6],[-15,11],[-17.2,14.7],[-17,21],[-13,27.6],[-10,29.6],[-9.6,32.6]];
const MADAGASCAR = [[44,-25],[47,-25.2],[50.4,-15.5],[49.4,-12],[47.2,-14],[44.2,-17]];
const PLACES: Record<string, [number, number]> = {
  algeria: [2.6, 28], angola: [17.5, -12.3], benin: [2.3, 9.3], botswana: [24, -22.3], "burkina faso": [-1.6, 12.3], burundi: [29.9, -3.4],
  "cabo verde": [-17.5, 15.5], "cape verde": [-17.5, 15.5], cameroon: [12.4, 5.7], "central african republic": [20.9, 6.6], chad: [18.7, 15.4],
  comoros: [43.3, -11.7], congo: [15.2, -0.7], "republic of the congo": [15.2, -0.7], "democratic republic of the congo": [23.6, -2.9], drc: [23.6, -2.9], "dr congo": [23.6, -2.9],
  "côte d'ivoire": [-5.5, 7.6], "cote d'ivoire": [-5.5, 7.6], "ivory coast": [-5.5, 7.6], djibouti: [42.6, 11.8], egypt: [30, 26.5], "equatorial guinea": [10.3, 1.6],
  eritrea: [39, 15.2], eswatini: [31.5, -26.5], swaziland: [31.5, -26.5], ethiopia: [39.5, 9], gabon: [11.6, -0.8], gambia: [-15.3, 13.4], "the gambia": [-15.3, 13.4],
  ghana: [-1, 7.9], guinea: [-10.9, 10.4], "guinea-bissau": [-15, 12], kenya: [37.9, 0.2], lesotho: [28.2, -29.6], liberia: [-9.4, 6.4], libya: [17.2, 26.3],
  madagascar: [46.9, -19], malawi: [34.3, -13.2], mali: [-3.5, 17.6], mauritania: [-10.9, 20.3], mauritius: [57.6, -20.3], morocco: [-6.3, 31.8],
  mozambique: [35.5, -18.7], namibia: [18.5, -22.6], niger: [8.1, 17.6], nigeria: [8, 9.5], rwanda: [29.9, -2], "são tomé and príncipe": [6.6, 0.2], "sao tome and principe": [6.6, 0.2],
  senegal: [-14.5, 14.5], seychelles: [55.5, -4.7], "sierra leone": [-11.8, 8.5], somalia: [46.2, 5.2], "south africa": [24, -29], "south sudan": [30.2, 7.3],
  sudan: [30.2, 15.6], tanzania: [34.9, -6.4], togo: [0.9, 8.6], tunisia: [9.5, 34], uganda: [32.3, 1.4], zambia: [27.8, -13.1], zimbabwe: [29.2, -19],
};
const place = (country: string) => PLACES[country.trim().toLowerCase()];
const px = (lon: number, lat: number) => [(lon + 20) * 5, (39 - lat) * 5];

function count<K>(items: Paper[], key: (p: Paper) => K) {
  const m = new Map<K, number>();
  for (const p of items) m.set(key(p), (m.get(key(p)) ?? 0) + 1);
  return m;
}

const panel = "min-w-0 rounded-xl border border-ws-line bg-ws-panel p-5";

export function Overview({ d, open, openPaper, go }: { d: Data; open: (scope: Scope | null) => void; openPaper: (reference: string) => void; go: (section: "tickets" | "volunteers" | "interest") => void }) {
  const papers = d.papers;
  const named = papers.filter((p) => p.country.trim());
  const countries = [...count(named, (p) => p.country.trim()).entries()].sort((a, b) => b[1] - a[1]);
  const onMap = countries.filter(([c]) => place(c));
  const tracks = count(papers, (p) => p.assigned_track ?? p.track);
  const cats = count(papers, (p) => p.capacity);
  const stages = count(papers, stageOf);
  const maxT = Math.max(1, ...tracks.values()), maxC = Math.max(1, ...cats.values()), maxS = Math.max(1, ...stages.values());
  const seats = d.tickets.filter((t) => t.status !== "cancelled").reduce((a, t) => a + t.quantity, 0);
  const recent = papers.slice(0, 6);
  const roles = new Map<string, number>(), vstatus = new Map<string, number>();
  for (const v of d.volunteers) { roles.set(v.role, (roles.get(v.role) ?? 0) + 1); vstatus.set(v.status, (vstatus.get(v.status) ?? 0) + 1); }
  const maxR = Math.max(1, ...roles.values());

  const tiles: [string, number, () => void][] = [
    ["Abstracts", papers.length, () => open(null)],
    ["Countries", countries.length, () => open(null)],
    ["Accepted", papers.filter((p) => p.status === "accepted").length, () => open({ kind: "stage", value: "accepted", label: "Accepted" })],
    ["Seats booked", seats, () => go("tickets")],
    ["Volunteers", d.volunteers.length, () => open({ kind: "role", value: "", label: "" })],
    ["Interest list", d.interest.length, () => go("interest")],
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ws-muted">Research Conference 2027</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.02em]">Overview</h1>
        </div>
        <Link href="/admin/team" className="text-sm text-ws-accent md:hidden">Team access</Link>
        <p className="text-sm text-ws-muted">{papers.length ? `Latest abstract ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).format(new Date(papers[0].created_at))}` : "No abstracts yet"}</p>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ws-line bg-ws-line sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map(([k, v, act]) => (
          <div key={k} className="bg-ws-panel">
            <button onClick={act} className="block h-full w-full p-4 text-left transition-colors duration-100 hover:bg-ws-subtle">
              <dt className="text-xs text-ws-muted">{k}</dt>
              <dd className="mt-1 text-3xl font-semibold tabular-nums">{v}</dd>
            </button>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section className={panel}>
          <h2 className="text-sm font-semibold">Where abstracts come from</h2>
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)] items-center gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <svg viewBox="0 0 400 380" className="h-auto w-full sm:max-w-[26rem]" role="img" aria-label={`Map of Africa with a dot for each of the ${onMap.length} countries abstracts come from`}>
              <polygon points={AFRICA.map(([lo, la]) => px(lo, la).join(",")).join(" ")} fill="#163a3f" stroke="#2c5a60" strokeWidth="1.5" />
              <polygon points={MADAGASCAR.map(([lo, la]) => px(lo, la).join(",")).join(" ")} fill="#163a3f" stroke="#2c5a60" strokeWidth="1.5" />
              {onMap.map(([c, n]) => {
                const [x, y] = px(...place(c)!);
                return (
                  <g key={c} onClick={() => open({ kind: "country", value: c, label: c })} className="cursor-pointer">
                    <title>{`${c}: ${n}`}</title>
                    <circle cx={x} cy={y} r={Math.min(26, 6 + n * 3)} fill="#5ce1e6" fillOpacity={0.22} />
                    <circle cx={x} cy={y} r={4} fill="#5ce1e6" />
                  </g>
                );
              })}
            </svg>
            <ul className="grid max-h-80 content-start gap-0.5 overflow-y-auto text-sm">
              {countries.map(([c, n]) => (
                <li key={c}>
                  <button onClick={() => open({ kind: "country", value: c, label: c })} className="flex w-full justify-between gap-3 rounded px-2 py-1 text-left hover:bg-ws-subtle">
                    <span className="truncate">{c}{!place(c) && <span className="ml-1 text-xs text-ws-muted">(not on map)</span>}</span><span className="tabular-nums text-ws-muted">{n}</span>
                  </button>
                </li>
              ))}
              {!countries.length && <li className="px-2 text-ws-muted">Countries appear here as abstracts arrive.</li>}
            </ul>
          </div>
        </section>

        <div className="grid min-w-0 gap-6">
          <section className={panel}>
            <h2 className="text-sm font-semibold">Tracks</h2>
            <ul className="mt-3 grid gap-1">
              {TRACKS.map((t) => {
                const n = tracks.get(t.id) ?? 0;
                return (
                  <li key={t.id}>
                    <button onClick={() => open({ kind: "track", value: t.id, label: t.title })} className="grid w-full gap-1 rounded px-1.5 py-1.5 text-left text-sm hover:bg-ws-subtle">
                      <span className="flex justify-between gap-3"><span className="truncate text-ws-muted">{t.title}</span><span className="tabular-nums">{n}</span></span>
                      <span className="h-2 rounded-full bg-ws-subtle"><span className="block h-full rounded-full" style={{ width: `${(n / maxT) * 100}%`, background: TRACK_HUE[t.id] }} /></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className={panel}>
            <h2 className="text-sm font-semibold">Review funnel</h2>
            <ol className="mt-4 flex items-end gap-1.5">
              {STAGES.map((s) => {
                const n = stages.get(s.id) ?? 0;
                return (
                  <li key={s.id} className="min-w-0 flex-1">
                    <button onClick={() => open({ kind: "stage", value: s.id, label: s.label })} className="block w-full text-center" title={`${s.label}: ${n}`}>
                      <span className="flex h-24 items-end"><span className="block w-full rounded-t bg-ws-accent/70 transition-colors hover:bg-ws-highlight" style={{ height: `${n ? 8 + (n / maxS) * 88 : 3}%` }} /></span>
                      <span className="mt-1 block text-xs tabular-nums">{n}</span>
                      <span className="block truncate text-[10px] text-ws-muted">{s.label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section className={panel}>
          <h2 className="text-sm font-semibold">Who is submitting</h2>
          <ul className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {CAPACITIES.map((c) => {
              const n = cats.get(c.id) ?? 0;
              return (
                <li key={c.id}>
                  <button onClick={() => open({ kind: "category", value: c.id, label: c.label })} className="grid w-full grid-cols-[minmax(0,8rem)_minmax(0,1fr)_2rem] items-center gap-3 rounded px-1 py-1 text-left text-sm hover:bg-ws-subtle">
                    <span className="truncate text-ws-muted">{c.label}</span>
                    <span className="h-2 rounded-full bg-ws-subtle"><span className="block h-full rounded-full bg-ws-highlight" style={{ width: `${(n / maxC) * 100}%` }} /></span>
                    <span className="text-right tabular-nums">{n}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        <section className={panel}>
          <h2 className="flex items-baseline justify-between text-sm font-semibold">Latest abstracts <button onClick={() => open(null)} className="text-xs font-normal text-ws-accent hover:underline">All papers</button></h2>
          <ul className="mt-3 grid">
            {recent.map((p) => (
              <li key={p.reference} className="border-t border-ws-line first:border-t-0">
                <button onClick={() => openPaper(p.reference)} className="grid w-full gap-0.5 rounded py-2.5 text-left hover:bg-ws-subtle">
                  <span className="truncate text-sm">{p.title}</span>
                  <span className="flex justify-between gap-3 text-xs text-ws-muted"><span className="truncate">{p.name}{p.country && `, ${p.country}`}</span><span className="shrink-0">{STAGES.find((s) => s.id === stageOf(p))!.label}</span></span>
                </button>
              </li>
            ))}
            {!recent.length && <li className="text-sm text-ws-muted">Abstracts appear here as they arrive.</li>}
          </ul>
        </section>
      </div>

      <section className={`${panel} mt-6`}>
        <h2 className="flex items-baseline justify-between text-sm font-semibold">
          Volunteers <button onClick={() => go("volunteers")} className="text-xs font-normal text-ws-accent hover:underline">All applications</button>
        </h2>
        {d.volunteers.length ? (
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div>
              <h3 className="text-xs text-ws-muted">By area</h3>
              <ul className="mt-2 grid gap-x-8 gap-y-1 sm:grid-cols-2">
                {VOLUNTEER_ROLES.map((r) => {
                  const n = roles.get(r.id) ?? 0;
                  return (
                    <li key={r.id}>
                      <button onClick={() => open({ kind: "role", value: r.id, label: r.label })} className="grid w-full gap-1 rounded px-1.5 py-1.5 text-left text-sm hover:bg-ws-subtle">
                        <span className="flex justify-between gap-3"><span className="truncate text-ws-muted">{r.label}</span><span className="tabular-nums">{n}</span></span>
                        <span className="h-2 rounded-full bg-ws-subtle"><span className="block h-full rounded-full bg-ws-accent" style={{ width: `${(n / maxR) * 100}%` }} /></span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div>
              <h3 className="text-xs text-ws-muted">By decision</h3>
              <ul className="mt-2 grid grid-cols-2 gap-2">
                {VOLUNTEER_STATUSES.map((s) => (
                  <li key={s.id}>
                    <button onClick={() => open({ kind: "vstatus", value: s.id, label: s.label })} className="block w-full rounded-lg border border-ws-line p-3 text-left hover:bg-ws-subtle">
                      <span className="block text-2xl font-semibold tabular-nums">{vstatus.get(s.id) ?? 0}</span>
                      <span className="text-xs text-ws-muted">{s.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-ws-muted">Applications to volunteer appear here as they arrive from the volunteer page.</p>
        )}
      </section>
    </div>
  );
}
