import Image from "next/image";
import type { TeamMember } from "@/lib/content";

/**
 * The team as a grid of square portraits, group by group, with name and role underneath. Someone
 * without a photo gets a soft tinted square with their initials. A group nobody has joined yet
 * shows a few empty squares marked as being confirmed, so no names are ever made up.
 */

// Soft tints of the Institute palette, picked by name so a person always gets the same one.
const TINTS = [
  "from-[#cfe9eb] to-[#a9cfd3]", // lagoon
  "from-[#d9f5f6] to-[#b3e3e6]", // turquoise
  "from-[#fff3b8] to-[#f3df86]", // yellow
  "from-[#efe8df] to-[#dccfbf]", // parchment
  "from-[#c9d7d9] to-[#9fb6b9]", // teal
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");

const tint = (name: string) => TINTS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TINTS.length];

const tile = "relative aspect-square w-full overflow-hidden rounded-2xl shadow-[0_1px_2px_rgb(0_62_69/0.08),0_8px_20px_-12px_rgb(0_62_69/0.35)]";

function Person({ member }: { member: TeamMember }) {
  return (
    <li>
      <div className={tile}>
        {member.photo ? (
          <Image src={member.photo} alt="" fill sizes="(min-width: 1024px) 180px, (min-width: 640px) 30vw, 45vw" className="object-cover" />
        ) : (
          <div aria-hidden="true" className={`grid size-full place-items-center bg-linear-to-br ${tint(member.name)}`}>
            <span className="font-display text-[2.25rem] font-semibold text-teal/70">{initials(member.name)}</span>
          </div>
        )}
      </div>
      <p className="mt-3 text-[1rem] leading-snug font-semibold text-ink">{member.name}</p>
      <p className="mt-0.5 text-[0.9rem] leading-snug text-ink-muted">{member.role}</p>
    </li>
  );
}

function Pending({ wideOnly }: { wideOnly?: boolean }) {
  return (
    <li aria-hidden="true" className={wideOnly ? "hidden sm:block" : undefined}>
      <div className="aspect-square w-full rounded-2xl border border-dashed border-teal/25 bg-paper/50" />
      <span className="mt-3 block h-3.5 w-3/4 rounded-full bg-teal/10" />
      <span className="mt-2 block h-3 w-1/2 rounded-full bg-teal/[0.06]" />
    </li>
  );
}

export function TeamGroup({ group, about, members }: { group: string; about?: string; members: TeamMember[] }) {
  const grid = "mt-6 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6";
  return (
    <section aria-labelledby={`team-${group}`}>
      <div className="border-b border-teal/15 pb-3">
        <h2 id={`team-${group}`} className="font-display text-[1.5rem] leading-tight font-bold text-teal">{group}</h2>
        {about && <p className="mt-1 text-[0.95rem] text-ink-muted">{about}</p>}
      </div>
      {members.length ? (
        <ul className={grid}>
          {members.map((m) => <Person key={m.name} member={m} />)}
        </ul>
      ) : (
        <>
          <ul className={grid}>
            {[0, 1, 2].map((n) => <Pending key={n} wideOnly={n === 2} />)}
          </ul>
          <p className="mt-4 text-[0.95rem] text-ink-muted">Being confirmed</p>
        </>
      )}
    </section>
  );
}
