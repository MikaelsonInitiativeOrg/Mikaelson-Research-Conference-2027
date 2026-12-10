export interface RecruitmentPosition {
  id?: string;
  slug: string;
  title: string;
  department: string;
  reportsTo: string;
  shortDescription: string;
  summary: string;
  responsibilities: string[];
  qualifications: string[];
  deadline: string; // ISO date YYYY-MM-DD
  status: "open" | "closed";
  published: boolean;
  sortOrder: number;
  applicationCount?: number;
}

export const DEFAULT_DEADLINE = "2026-12-17";

export const DISCONTINUED_POSITION_SLUGS = [
  "operations-assistant",
  "evaluation-impact-officer",
] as const;

export function isDiscontinuedPosition(slug: string): boolean {
  return (DISCONTINUED_POSITION_SLUGS as readonly string[]).includes(slug);
}

export const SEED_POSITIONS: RecruitmentPosition[] = [
  {
    slug: "venue-logistics-lead",
    title: "Venue & Logistics Lead",
    department: "Operations & Logistics",
    reportsTo: "Assistant Conference Director",
    shortDescription:
      "Lead venue selection, supplier coordination, room setups, AV requirements, and on-site logistics across the conference.",
    summary:
      "The Venue & Logistics Lead oversees all physical and operational logistics for the conference, ensuring venues, vendors, equipment, and on-site movement run smoothly before and during the event.",
    responsibilities: [
      "Identify, evaluate, and coordinate with conference venues in Lagos, including site visits and booking logistics.",
      "Manage relationships and contracts with external vendors (catering, AV/sound, stage setup, signage, and printing).",
      "Plan room layouts, breakout room setups, registration desk flow, and directional signage.",
      "Coordinate equipment, materials, and supplies delivery, setup, and teardown.",
      "Oversee on-site logistics during the conference, troubleshooting venue and technical issues in real time.",
    ],
    qualifications: [
      "Experience in event planning, conference logistics, hospitality, or venue management.",
      "Strong organisational, vendor-negotiation, and problem-solving skills.",
      "Familiarity with Lagos event venues and local service providers is a strong advantage.",
      "Ability to stay calm and decisive under live event pressure.",
    ],
    deadline: DEFAULT_DEADLINE,
    status: "open",
    published: true,
    sortOrder: 1,
  },
  {
    slug: "finance-officer",
    title: "Finance Officer",
    department: "Finance & Administration",
    reportsTo: "Conference Director",
    shortDescription:
      "Manage conference budgets, track expenses and revenues, process vendor payments, and maintain transparent financial records.",
    summary:
      "The Finance Officer is responsible for the financial integrity of the conference—building and tracking budgets, overseeing disbursements, reconciling sponsorship and ticket income, and preparing financial reports.",
    responsibilities: [
      "Develop, maintain, and monitor the overall conference budget across all teams and workstreams.",
      "Review, approve, and process vendor invoices, reimbursements, and team expense requests.",
      "Track ticket revenue, sponsorship inflows, and grant disbursements with accurate documentation.",
      "Maintain up-to-date ledgers, receipts, and financial audit trails.",
      "Prepare periodic financial summaries for the Conference Director and post-conference financial closeout reports.",
    ],
    qualifications: [
      "Background or experience in accounting, finance, auditing, or project financial management.",
      "High proficiency in spreadsheets (Excel / Google Sheets) and maintaining accurate financial records.",
      "Strong attention to detail, integrity, and adherence to approval workflows.",
    ],
    deadline: DEFAULT_DEADLINE,
    status: "open",
    published: true,
    sortOrder: 2,
  },
  {
    slug: "speaker-liaison",
    title: "Speaker Liaison",
    department: "Programme & Speaker Relations",
    reportsTo: "Programme Chair and Assistant Conference Director",
    shortDescription:
      "Serve as the primary point of contact for keynote speakers, panellists, and moderators from invitation through conference day.",
    summary:
      "The Speaker Liaison ensures every keynote speaker, panellist, and session chair receives a warm, professional, and seamless experience—from onboarding and briefing materials to travel/schedule coordination and on-site hosting.",
    responsibilities: [
      "Manage ongoing communication with confirmed speakers, panellists, and moderators.",
      "Collect speaker bios, headshots, session abstracts, and presentation slides ahead of deadlines.",
      "Coordinate speaker briefing calls, technical checks, and run-of-show schedules with the Programme Chair.",
      "Support travel, accommodation, or local hospitality arrangements for invited guests where applicable.",
      "Welcome and host speakers on-site, ensuring they are briefed and ready ahead of their sessions.",
    ],
    qualifications: [
      "Excellent written and verbal communication skills with a polished, diplomatic tone.",
      "High attention to detail and strong follow-through on deadlines.",
      "Experience working with academics, senior executives, policymakers, or special guests.",
    ],
    deadline: DEFAULT_DEADLINE,
    status: "open",
    published: true,
    sortOrder: 3,
  },
  {
    slug: "community-ambassador-lead",
    title: "Community Ambassador Lead",
    department: "Communications & Outreach",
    reportsTo: "Communications & Marketing Lead",
    shortDescription:
      "Recruit and coordinate campus and community ambassadors to drive abstract submissions, registrations, and grassroots visibility.",
    summary:
      "The Community Ambassador Lead builds and mobilises a network of student, academic, and professional ambassadors across universities and research communities to amplify the conference's reach across Africa and the diaspora.",
    responsibilities: [
      "Recruit, onboard, and coordinate campus and community ambassadors across target institutions.",
      "Equip ambassadors with outreach toolkits, key dates, and messaging guidelines.",
      "Track ambassador outreach milestones, referrals, and community engagement metrics.",
      "Build partnerships with student associations, research groups, and early-career networks.",
      "Represent the conference in community briefings and virtual info sessions.",
    ],
    qualifications: [
      "Strong interpersonal, communication, and community-building skills.",
      "Existing connections to university communities, student associations, research groups, or professional networks.",
      "Self-driven, energetic, and able to motivate a distributed volunteer/ambassador network.",
    ],
    deadline: DEFAULT_DEADLINE,
    status: "open",
    published: true,
    sortOrder: 4,
  },
  {
    slug: "content-design-lead",
    title: "Content & Design Lead",
    department: "Communications & Design",
    reportsTo: "Communications & Marketing Lead",
    shortDescription:
      "Own the visual identity, social graphics, speaker announcements, programme booklets, and print/digital collateral.",
    summary:
      "The Content & Design Lead shapes the visual expression of the conference—translating the Mikaelson Institute brand into compelling digital graphics, speaker cards, stage visuals, and print-ready publications.",
    responsibilities: [
      "Create visual assets for social media campaigns, call-for-papers announcements, and speaker spotlights.",
      "Design the conference programme booklet, event signage, name badges, and stage/slide templates.",
      "Maintain visual consistency across all digital and print materials in line with brand guidelines.",
      "Collaborate with the Communications & Marketing Lead on campaign copy and content calendars.",
      "Deliver print-ready files on schedule in coordination with the Venue & Logistics Lead.",
    ],
    qualifications: [
      "Demonstrated graphic design and visual communication skills (Canva, Figma, Adobe Illustrator, Photoshop, or similar).",
      "Must have a portfolio of previous design or editorial work.",
      "Strong eye for typography, layout, and meeting tight campaign turnarounds.",
    ],
    deadline: DEFAULT_DEADLINE,
    status: "open",
    published: true,
    sortOrder: 5,
  },
];

export function formatDeadline(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function isDeadlinePassed(isoDate: string): boolean {
  const endOfDay = new Date(`${isoDate}T23:59:59Z`);
  if (Number.isNaN(endOfDay.getTime())) return false;
  return Date.now() > endOfDay.getTime();
}
