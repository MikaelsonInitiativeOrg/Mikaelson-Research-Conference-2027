import type { RecruitmentPosition } from "./positions";

export interface DepartmentTheme {
  bg: string;
  text: string;
  mutedText: string;
  badgeBg: string;
  heightDesktop: number;
}

export interface DepartmentItem {
  name: string;
  number: string;
  positions: RecruitmentPosition[];
  openCount: number;
  theme: DepartmentTheme;
}

const DEPARTMENT_THEMES: Record<string, Omit<DepartmentTheme, "heightDesktop">> = {
  "Operations & Logistics": {
    bg: "#104638",
    text: "#FBF5EA",
    mutedText: "rgba(251, 245, 234, 0.78)",
    badgeBg: "rgba(251, 245, 234, 0.14)",
  },
  "Finance & Administration": {
    bg: "#B8472D",
    text: "#FBF5EA",
    mutedText: "rgba(251, 245, 234, 0.82)",
    badgeBg: "rgba(251, 245, 234, 0.16)",
  },
  "Programme & Speaker Relations": {
    bg: "#187D86",
    text: "#FBF5EA",
    mutedText: "rgba(251, 245, 234, 0.8)",
    badgeBg: "rgba(251, 245, 234, 0.16)",
  },
  "Monitoring, Evaluation & Impact": {
    bg: "#E9B447",
    text: "#123D37",
    mutedText: "rgba(18, 61, 55, 0.78)",
    badgeBg: "rgba(18, 61, 55, 0.12)",
  },
  "Communications & Outreach": {
    bg: "#C65A3B",
    text: "#FBF5EA",
    mutedText: "rgba(251, 245, 234, 0.82)",
    badgeBg: "rgba(251, 245, 234, 0.16)",
  },
  "Communications & Design": {
    bg: "#167C8A",
    text: "#FBF5EA",
    mutedText: "rgba(251, 245, 234, 0.8)",
    badgeBg: "rgba(251, 245, 234, 0.16)",
  },
};

const FALLBACK_THEMES: Omit<DepartmentTheme, "heightDesktop">[] = [
  {
    bg: "#0D5C4B",
    text: "#FBF5EA",
    mutedText: "rgba(251, 245, 234, 0.8)",
    badgeBg: "rgba(251, 245, 234, 0.16)",
  },
  {
    bg: "#D48C2A",
    text: "#123D37",
    mutedText: "rgba(18, 61, 55, 0.78)",
    badgeBg: "rgba(18, 61, 55, 0.12)",
  },
];

// Architectural height rhythm inspired by the conference flyer
const PILLAR_HEIGHTS = [292, 348, 318, 376, 332, 358, 308];

export function buildDepartments(
  positions: RecruitmentPosition[],
  isPositionClosed: (pos: RecruitmentPosition) => boolean,
): DepartmentItem[] {
  const grouped = new Map<string, RecruitmentPosition[]>();

  for (const pos of positions) {
    const existing = grouped.get(pos.department);
    if (existing) {
      existing.push(pos);
    } else {
      grouped.set(pos.department, [pos]);
    }
  }

  return Array.from(grouped.entries()).map(([name, deptPositions], idx) => {
    const baseTheme =
      DEPARTMENT_THEMES[name] ?? FALLBACK_THEMES[idx % FALLBACK_THEMES.length];
    const heightDesktop = PILLAR_HEIGHTS[idx % PILLAR_HEIGHTS.length];
    const openCount = deptPositions.filter((p) => !isPositionClosed(p)).length;

    return {
      name,
      number: String(idx + 1).padStart(2, "0"),
      positions: deptPositions,
      openCount,
      theme: {
        ...baseTheme,
        heightDesktop,
      },
    };
  });
}
