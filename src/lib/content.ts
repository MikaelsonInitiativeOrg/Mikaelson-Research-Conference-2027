// All conference copy lives here so it can be corrected in one place.
// Facts not yet decided (venue, fees, speakers, sponsors) are written
// as "to be announced" on the site rather than invented.

export const CONFERENCE = {
  name: "Mikaelson Institute Research Conference 2027",
  shortName: "Research Conference 2027",
  theme: "At the Frontier: Knowledge Production from Africa",
  host: "Mikaelson Institute for African Studies",
  email: "institute@mikaelsoninitiative.org",
  assistantDirectorEmail: "juwon@mikaelsoninitiative.org",
  instituteUrl: "https://institute.mikaelsoninitiative.org/",
  siteUrl: "https://conference.mikaelsongroup.com",
  abstractWordLimit: 300,
  // The confirmed dates: Friday 27 and Saturday 28 August 2027. Every page, the
  // countdown and the emails read them from here, so change them only here.
  // startDate is when the countdown ends: the start of the opening day, West Africa
  // Time. Change the time once the opening session's time is set.
  startDate: "2027-08-27T00:00:00+01:00" as string | null,
  endDate: "2027-08-29T00:00:00+01:00" as string | null, // the end of the closing day
  dateLabel: "August 27–28, 2027" as string | null,
  days: ["Friday, August 27, 2027", "Saturday, August 28, 2027"],
  venue: null as string | null, // e.g. "Lagos, Nigeria"
};

/** The short biography on the submission form. */
export const BIO_WORD_LIMIT = 150;

export type Capacity = {
  id: string;
  label: string; // plural, for tabs and the marquee
  as: string; // "Submit as a …"
  lead: string;
  fits: string[];
};

export const CAPACITIES: Capacity[] = [
  {
    id: "researchers",
    label: "Researchers",
    as: "a researcher",
    lead: "Bring finished studies or work still in progress. Reviewers from your field read it, and people from six other callings hear it.",
    fits: ["Full papers and working papers", "Literature and archive studies", "Panels built around one question"],
  },
  {
    id: "scientists",
    label: "Scientists",
    as: "a scientist",
    lead: "Lab results, field measurements, new methods and datasets all belong here, including the experiments that did not go as planned.",
    fits: ["Experimental and field findings", "Methods and instruments", "Datasets others can build on"],
  },
  {
    id: "students",
    label: "Students",
    as: "a student",
    lead: "Undergraduate and postgraduate work is reviewed on its merits. A thesis chapter, a final-year project or a poster is enough to start.",
    fits: ["Thesis and dissertation chapters", "Final-year and capstone projects", "Posters and short talks"],
  },
  {
    // The ids stay as they were, so submissions already saved keep their category.
    id: "doctors",
    label: "Health workers",
    as: "a health worker",
    lead: "What you see in the clinic and the ward is evidence. Share studies, case reports and what you have learned about care in practice.",
    fits: ["Clinical studies and case reports", "Public health and community care", "Audits of what changed outcomes"],
  },
  {
    id: "engineers",
    label: "Engineers",
    as: "an engineer",
    lead: "Show what you built, how it held up outside the workshop, and what you would do differently next time.",
    fits: ["Systems built and tested", "Design and feasibility studies", "Lessons from field deployment"],
  },
  {
    id: "religious-leaders",
    label: "Religious leaders",
    as: "a religious leader",
    lead: "Faith communities hold long records of how people live, give, grieve and decide. Bring that knowledge as research.",
    fits: ["Theology, ethics and belief", "Oral and written traditions", "Studies of community life"],
  },
  {
    id: "politicians",
    label: "Policymakers",
    as: "a policymaker",
    lead: "Policy is tested in public. Submit what you tried, what the evidence showed and what it cost.",
    fits: ["Policy papers and reviews", "Governance case studies", "Evidence from programmes you ran"],
  },
  {
    id: "everyone-else",
    label: "Other contributors",
    as: "an independent researcher or practitioner",
    lead: "Independent researchers and community-based practitioners, along with writers, artists, lawyers, teachers, farmers, organisers and elders: if you have studied something carefully, there is a place for it.",
    fits: ["Independent scholarship", "Practice and community reports", "Creative work with a research question"],
  },
];

export type Track = { id: string; title: string; summary: string; topics: string[] };

// The first five are the Institute's own research areas. The last three are
// added for the conference so clinical, engineering and legal work has a home.
export const TRACKS: Track[] = [
  {
    id: "history",
    title: "History & Decolonization",
    summary: "The continent's past read as one continuous record.",
    topics: ["Pre-colonial states and trade", "Colonial rule and resistance", "Independence and what followed", "Archives, memory and restitution"],
  },
  {
    id: "society",
    title: "Society, Politics & Economics",
    summary: "How people are governed, how they earn, and who decides.",
    topics: ["Governance and public institutions", "Elections, parties and civic life", "Markets, labour and development", "Law, rights and justice"],
  },
  {
    id: "arts",
    title: "Arts, Literature & Culture",
    summary: "What people make, perform, write and pass on.",
    topics: ["Literature and languages", "Music, film and performance", "Visual art and design", "Heritage and cultural policy"],
  },
  {
    id: "religion",
    title: "Religion, Philosophy & Lived Experience",
    summary: "Belief, ethics and the questions people live by.",
    topics: ["Theology and comparative religion", "African philosophy and ethics", "Ritual, healing and community", "Faith in public life"],
  },
  {
    id: "stem",
    title: "STEM & Metaphysics",
    summary: "Science and mathematics, and the ideas that sit beneath them.",
    topics: ["Natural and physical sciences", "Mathematics and computing", "Indigenous knowledge systems", "Philosophy of science"],
  },
  {
    id: "health",
    title: "Health & Medicine",
    summary: "Evidence from clinics, wards, laboratories and communities.",
    topics: ["Clinical research and case reports", "Public health and epidemiology", "Traditional and integrative medicine", "Health systems and policy"],
  },
  {
    id: "engineering",
    title: "Engineering & Applied Technology",
    summary: "Things built to work, and what was learned building them.",
    topics: ["Energy, water and infrastructure", "Software, data and AI", "Agriculture and manufacturing", "Design for local conditions"],
  },
  {
    id: "law",
    title: "Law & Social Order",
    summary: "How societies make rules, keep order and settle disputes.",
    topics: ["Constitutional, statutory and customary law", "Courts, policing and justice systems", "Human rights and access to justice", "Conflict, peace and security"],
  },
];

export const FORMATS = [
  { id: "paper", title: "Full paper", body: "A complete study, presented in a session with questions from the room." },
  { id: "work-in-progress", title: "Work in progress", body: "Early findings you want tested before you finish writing." },
  { id: "poster", title: "Poster", body: "One board, one idea, and conversations with whoever stops." },
  { id: "panel", title: "Panel", body: "Three or four people from different callings on a single question." },
  { id: "practice-report", title: "Practice or policy report", body: "What you did in the clinic, the field or in office, and what it showed." },
];

export const STEPS = [
  { title: "Choose your capacity and track", body: "Say who you are submitting as and which track fits best. Reviewers can move it if another suits it better." },
  { title: "Send an abstract", body: `Up to ${CONFERENCE.abstractWordLimit} words on your question, what you did and what you found. No file needed at this stage.` },
  { title: "Review", body: "People who work in your field read every abstract, with a second reader from outside it." },
  { title: "Decision", body: "You hear by email whether your work is accepted, and in which format." },
  { title: "Present in 2027", body: `Share it with the room on ${CONFERENCE.dateLabel}. Accepted papers are considered for the Institute's library.` },
];

export const FAQS = [
  {
    q: "Who can submit?",
    a: "Anyone with research to share. You do not need a university post, a doctorate or a title. Choose the capacity that describes you best when you submit.",
  },
  {
    q: "Can students submit?",
    a: "Yes. Undergraduate and postgraduate work is reviewed the same way as everything else.",
  },
  {
    q: "My work does not fit one track. What should I do?",
    a: "Pick the closest track and say so in your abstract. Reviewers can move a submission, and work that crosses fields is welcome.",
  },
  {
    q: "When and where is the conference?",
    a: `It takes place on ${CONFERENCE.days.join(" and ")}. The venue has not been announced yet. Register your interest and we will email you as soon as it is set.`,
  },
  {
    q: "Is there a fee to submit or attend?",
    a: "Sending an abstract through this site costs nothing. Attending needs a ticket, priced by who you are so that everyone can come: Student ₦10,000, Academic ₦30,000, Professional ₦100,000, Executive ₦250,000 and Patron ₦500,000, each for both days. Paying from outside Nigeria? The same tickets are $10, $25, $75, $175 and $350, payable by card, mobile money or crypto. Tickets bought by 18 January 2027 are 20% off, and orders of 10 or more Student or Academic tickets are 15% off. Accepted presenters buy the ticket for their category.",
  },
  {
    q: "What happens after I submit?",
    a: "You get a reference for your abstract. It is then read by reviewers, and you are told the decision by email.",
  },
];

// Session kinds, not a timetable. The schedule is published closer to the conference.
export const PROGRAMME = [
  { id: "papers", title: "Papers", tone: "lagoon", body: "Track sessions where full papers and work in progress are presented and questioned." },
  { id: "posters", title: "Posters", tone: "teal", body: "An open hall of posters and practice reports, with their authors beside them." },
  { id: "panels", title: "Panels", tone: "yellow", body: "People from different callings on one question, with the room joining in." },
];

// Speaker places still to be filled. No names are shown until they are confirmed.
export const SPEAKER_SLOTS = [
  "Opening keynote",
  "History & Decolonization",
  "Society, Politics & Economics",
  "Health & Medicine",
  "Engineering & Applied Technology",
  "Closing keynote",
];

export const SPONSOR_TIERS = [
  { title: "Headline Sponsor", places: 1, body: "One organisation, named beside the conference everywhere it appears." },
  { title: "Sponsors", places: 3, body: "Host a track, fund student places or sponsor a session." },
  { title: "Community sponsors", places: 4, body: "Universities, hospitals, faith bodies and societies that bring their people." },
];

export type Ticket = {
  id: string;
  title: string;
  body: string; // who the ticket is for
  perks: string[]; // what it includes
  price: number | null; // for both days, in whole units of the currency; null until it is announced
  currency: string; // ISO code Paystack accepts for the account, e.g. "NGN"
  usd: number; // the same ticket in US dollars, paid through Bachs by buyers outside Nigeria
  group?: boolean; // counts towards the group discount
  proof?: "student"; // buyers are asked to upload proof of status after paying
};

// The five tiers agreed in "MIRC 2027: Ticket Tiers and Two-Day Programme"
// (sales opened 20 December 2026). Prices cover both days.
export const TICKETS: Ticket[] = [
  {
    id: "student",
    title: "Student",
    body: "Undergraduate and postgraduate students with a valid student ID.",
    perks: ["Full access to both days, poster sessions and workshops", "E-certificate of attendance"],
    price: 10_000,
    currency: "NGN",
    usd: 10,
    group: true,
    proof: "student",
  },
  {
    id: "academic",
    title: "Academic",
    body: "Lecturers, early-career researchers, NGO and civil society researchers.",
    perks: ["Everything in Student", "Conference tote and notebook", "Lunch on both days", "Printed programme"],
    price: 30_000,
    currency: "NGN",
    usd: 25,
    group: true,
  },
  {
    id: "professional",
    title: "Professional",
    body: "Researchers and practitioners in industry, consulting, health, engineering and media.",
    perks: ["Everything in Academic", "Nigerian cuisine lunch", "A conference attire accessory", "Reserved networking session"],
    price: 100_000,
    currency: "NGN",
    usd: 75,
  },
  {
    id: "executive",
    title: "Executive",
    body: "Senior executives, directors, diplomats and senior public servants.",
    perks: ["Everything in Professional", "The full conference attire", "Reserved seating and the VIP lounge", "Welcome package delivered to you"],
    price: 250_000,
    currency: "NGN",
    usd: 175,
  },
  {
    id: "patron",
    title: "Patron",
    body: "Government officials, high-net-worth guests and institutional leaders.",
    perks: ["Everything in Executive", "A printed invitation and front-row seating", "A private session with the keynote speakers", "Named as a Patron in the programme"],
    price: 500_000,
    currency: "NGN",
    usd: 350,
  },
];

/** Tickets no longer sold, kept so older orders still show a name in the admin and emails. */
export const RETIRED_TICKETS: Pick<Ticket, "id" | "title">[] = [
  { id: "conference", title: "Conference ticket (reserved before prices were set)" },
];

/** Currencies a buyer can pay in: naira through Paystack, US dollars through Bachs. */
export const PAY_CURRENCIES = ["NGN", "USD"] as const;
export type PayCurrency = (typeof PAY_CURRENCIES)[number];

export const ALL_TICKET_NAMES = [...TICKETS, ...RETIRED_TICKETS];

// Discounts. Only the larger one that applies is given; they never add up.
export const EARLY_BIRD = { percent: 20, until: "2027-01-18T23:59:59+01:00", untilLabel: "18 January 2027" };
export const GROUP_DISCOUNT = { percent: 15, minQuantity: 10 };

/** Days after buying a Student ticket to upload proof of status. */
export const STUDENT_PROOF_DAYS = 7;

export const MAX_TICKETS_PER_ORDER = 50;

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** A count as a word ("seven"), so headings follow the lists above when they change. */
export function countWord(n: number, capital = false) {
  const word = NUMBER_WORDS[n] ?? String(n);
  return capital ? word[0].toUpperCase() + word.slice(1) : word;
}

// ── Volunteers ──
// The areas someone can volunteer in on /volunteer. The form, the API and the admin all read this list.

export const VOLUNTEER_ROLES = [
  { id: "venue-logistics-lead", label: "Venue & Logistics Lead", body: "Plan and manage the conference venue, logistics, and physical arrangements before and during the event." },
  { id: "finance-officer", label: "Finance Officer", body: "Responsible for tracking the conference budget, recording expenses, and ensuring that all financial activities are properly documented." },
  { id: "speaker-liaison", label: "Speaker Liaison", body: "Serve as the main contact person for invited speakers, panellists, and special guests, ensuring they receive the information and support they need before and during the conference." },
  { id: "community-ambassador-lead", label: "Community Ambassador Lead", body: "Lead efforts to promote the conference through university communities, research groups, professional associations, and other academic networks." },
  { id: "legal-review-volunteer", label: "Legal Review Volunteer", body: "Review official conference documents, agreements, and policies to ensure legal accuracy, clarity, and compliance with relevant requirements." },
  // { id: "welcome", label: "Registration & welcome desk", body: "Greet arrivals, check tickets in and help people find their way." },
  // { id: "sessions", label: "Session & speaker support", body: "Keep sessions on time, look after speakers and carry the microphone for questions." },
  // { id: "programme", label: "Programme & review support", body: "Help coordinate abstracts, reviewers and the schedule in the months before." },
  // { id: "media", label: "Media & social", body: "Photograph, film and post about the conference, before it and on the day." },
  // { id: "tech", label: "Tech & AV", body: "Run projectors, sound and any livestream, and keep the rooms working." },
  // { id: "logistics", label: "Logistics & hospitality", body: "Set up rooms, manage supplies and look after guests." },
  // { id: "other", label: "Other", body: "Something else you would like to help with." },
] as const;

// ── Team ──
// The people organising the conference, by group, shown as a photo grid on /team. A group with
// no one in it yet shows as "being confirmed". Add a person only once they have agreed to be listed.
// photo: a square image in public/team, e.g. "/team/ada-obi.jpg". Without one, their initials show.

export type TeamMember = { name: string; role: string; photo?: string };

export const TEAM: { group: string; about?: string; members: TeamMember[] }[] = [
  {
    group: "Conference leadership",
    members: [
      { name: "Michael Olukayode", role: "Conference Director", photo: "/team/michael-olukayode.jpg" },
      { name: "Juwon Mayowa", role: "Assistant Conference Director", photo: "/team/juwon-mayowa.jpg" },
      { name: "Omojuola Timothy", role: "Programme Chair", photo: "/team/timothy-omojuola.jpg" },
      { name: "Christianah Sunday", role: "Ethics and Code of Conduct Lead", photo: "/team/christianah-sunday.jpg" },
      { name: "Constance Etiosa", role: "Sponsorship and Partnership Lead", photo: "/team/constance-etiosa.jpg" },
    ],
  },
  {
    group: "Programme committee",
    about: "They read the abstracts and shape the programme.",
    members: [
      { name: "Boluwatife Adeleke", role: "Founder & Executive Director, ThriveRise Foundation", photo: "/team/boluwatife-adeleke.jpg" },
    ],
  },
  {
    group: "Operations and logistics",
    about: "Venue, registration and everything on the day.",
    members: [
      { name: "Nicholas Awoyemi", role: "Operations Lead", photo: "/team/nicholas-awoyemi.jpg" },
      { name: "Yusuff Fareedah", role: "Volunteer Coordinator", photo: "/team/fareedah-yusuff.jpg" },
      { name: "Abdulra'uf Rabiu", role: "Web and Technology Lead", photo: "/team/abdulrauf-rabiu.jpg" },
      { name: "Kevin Akinwunmi", role: "Sponsorship and Partnership Support", photo: "/team/kevin-akinwunmi-2.jpg" },
      { name: "Rita Emmanuella", role: "Registration Coordinator", photo: "/team/rita-emmanuella.jpg" },
    ],
  },
  {
    group: "Communications",
    about: "The website, social media and press.",
    members: [
      { name: "Olorunfemi Temiloluwa", role: "Marketing and Communications Lead", photo: "/team/temiloluwa-olorunfemi.jpg" },
      { name: "Olatunbosun Balogun", role: "Marketing and Communications Support", photo: "/team/olatunbosun-balogun.jpg" },
    ],
  },
  {
    group: "Volunteers",
    about: "The people who keep the day running, from the welcome desk to the session rooms.",
    members: [],
  },
];
