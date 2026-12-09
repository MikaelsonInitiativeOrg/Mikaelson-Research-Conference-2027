import { Burst, Clover, Pill, Twin } from "@/components/shapes";
import { CAPACITIES, CONFERENCE, FORMATS, TRACKS } from "@/lib/content";

const TOPICS = [
  "Public health", "Governance", "African philosophy", "Energy", "Oral traditions", "Software and AI",
  "Archives", "Epidemiology", "Literature", "Public policy", "Theology", "Agriculture", "Law and rights", "and more",
];

const PILL_TONES = ["bg-turquoise text-teal", "bg-parchment text-teal", "bg-yellow text-teal", "bg-lagoon text-paper"];

// Every number here is counted from the site's own content, never estimated.
const STATS = [
  { value: String(TRACKS.length), label: "Tracks", tone: "bg-lagoon text-paper" },
  { value: String(CAPACITIES.length), label: "Capacities to submit in", tone: "bg-yellow text-teal" },
  { value: String(FORMATS.length), label: "Ways to present", tone: "bg-turquoise text-teal" },
  { value: String(CONFERENCE.abstractWordLimit), label: "Words in an abstract", tone: "bg-parchment text-teal" },
];

const PEOPLE = [
  { label: "Researchers", tone: "bg-parchment-soft text-teal", shape: <Clover color="var(--lagoon)" className="size-24" /> },
  { label: "Health workers", tone: "bg-teal text-parchment", shape: <Burst className="size-24" /> },
  { label: "Students", tone: "bg-parchment-soft text-teal", shape: <Twin color="var(--teal)" className="size-24" /> },
  { label: "Religious leaders", tone: "bg-teal text-parchment", shape: <Clover className="size-24" /> },
];

function TopicRun() {
  return (
    <div className="marquee-group gap-3 pr-3">
      {TOPICS.map((topic, n) => (
        <Pill key={topic} className={PILL_TONES[n % PILL_TONES.length]}>
          {topic}
        </Pill>
      ))}
    </div>
  );
}

function TileRun() {
  return (
    <div className="marquee-group gap-6 pr-6">
      {PEOPLE.map((person, n) => (
        <div key={person.label} className="contents">
          <div className={`tile flex h-64 w-52 flex-col items-center justify-center gap-5 sm:h-72 sm:w-60 ${person.tone}`}>
            <span className="handles" />
            {person.shape}
            <p className="font-display text-xl font-bold">{person.label}</p>
          </div>
          <div className={`tile flex h-64 w-52 flex-col items-center justify-center gap-3 sm:h-72 sm:w-60 ${STATS[n].tone}`}>
            <span className="handles" />
            <p className="font-display text-[4.5rem] leading-none font-bold">{STATS[n].value}</p>
            <Pill className="bg-paper text-teal">{STATS[n].label}</Pill>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TileStrip() {
  return (
    <section className="on-dark overflow-hidden bg-teal-panel py-16 text-parchment md:py-20">
      <h2 className="text-center font-display text-2xl font-bold text-parchment/70">Research from every field</h2>

      <div className="marquee-track mt-6 overflow-hidden" aria-hidden="true">
        <div className="marquee marquee-reverse" style={{ ["--speed" as string]: "55s" }}>
          <TopicRun />
          <TopicRun />
        </div>
      </div>

      <div className="marquee-track mt-10 overflow-hidden py-2" aria-hidden="true">
        <div className="marquee" style={{ ["--speed" as string]: "48s" }}>
          <TileRun />
          <TileRun />
        </div>
      </div>

      <ul className="sr-only">
        {STATS.map((stat) => (
          <li key={stat.label}>
            {stat.value} {stat.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
