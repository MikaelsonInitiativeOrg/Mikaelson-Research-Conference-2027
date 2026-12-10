"use client";

import { useRef, type KeyboardEvent } from "react";
import type { DepartmentItem } from "@/lib/recruitment/departments";

interface DepartmentPillarsProps {
  departments: DepartmentItem[];
  selectedDepartment: string;
  totalPositions: number;
  onSelectDepartment: (department: string) => void;
}

const PATTERN_SWATCHES = ["#104638", "#E9B447", "#B8472D", "#187D86"];

export function DepartmentPillars({
  departments,
  selectedDepartment,
  totalPositions,
  onSelectDepartment,
}: DepartmentPillarsProps) {
  const pillarRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isAll = selectedDepartment === "all";

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (index + 1) % departments.length;
      pillarRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (index - 1 + departments.length) % departments.length;
      pillarRefs.current[prev]?.focus();
    }
  }

  return (
    <section
      aria-label="Department selector"
      className="relative overflow-hidden rounded-3xl border border-teal/15 bg-[#FBF5EA] shadow-sm"
    >
      {/* Top editorial control bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[#123D37]/10 px-5 py-4 sm:px-8">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B8472D]">
            Organising Committee · {departments.length} Departments
          </p>
          <p className="mt-0.5 text-sm text-[#123D37]/75">
            Select a pillar to explore its open roles, or view every position below.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectDepartment("all")}
          aria-pressed={isAll}
          className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123D37] ${
            isAll
              ? "bg-[#104638] text-[#FBF5EA] shadow-xs"
              : "border border-[#123D37]/25 bg-white/80 text-[#123D37] hover:border-[#104638] hover:bg-white"
          }`}
        >
          <span>All Departments</span>
          <span
            className={`rounded-full px-1.5 py-0.5 text-[11px] ${
              isAll
                ? "bg-[#FBF5EA]/20 text-[#FBF5EA]"
                : "bg-[#123D37]/10 text-[#123D37]"
            }`}
          >
            {totalPositions}
          </span>
        </button>
      </div>

      {/* Desktop & Tablet: Architectural vertical pillars */}
      <div className="relative hidden md:block">
        {/* Soft circular sun/halo behind the pillars */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-8 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#F2E7CE] lg:h-[470px] lg:w-[470px]"
        />

        <div className="relative z-10 mx-auto flex max-w-5xl items-end justify-center gap-3 px-6 pt-12 lg:gap-4 lg:px-10">
          {departments.map((dept, index) => {
            const isSelected = selectedDepartment === dept.name;
            const roleLabel =
              dept.positions.length === 1
                ? "1 position"
                : `${dept.positions.length} positions`;

            return (
              <button
                key={dept.name}
                ref={(el) => {
                  pillarRefs.current[index] = el;
                }}
                type="button"
                onClick={() => onSelectDepartment(dept.name)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                aria-pressed={isSelected}
                aria-label={`${dept.number} — ${dept.name} (${roleLabel})`}
                style={{
                  height: `${dept.theme.heightDesktop}px`,
                  backgroundColor: dept.theme.bg,
                  color: dept.theme.text,
                }}
                className={`group relative flex w-22 flex-col items-center justify-between rounded-t-full px-2.5 pt-7 pb-5 text-center transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#123D37] lg:w-28 lg:pt-8 ${
                  isSelected
                    ? "z-20 -translate-y-6 scale-[1.02] shadow-[0_24px_42px_-12px_rgba(18,61,55,0.42)] ring-4 ring-[#123D37]/25 motion-reduce:translate-y-0 motion-reduce:scale-100"
                    : "z-10 hover:z-20 hover:-translate-y-5 hover:shadow-[0_20px_36px_-12px_rgba(18,61,55,0.32)] motion-reduce:hover:translate-y-0"
                }`}
              >
                {/* Top department number & role count */}
                <div className="flex flex-col items-center gap-1.5">
                  <span className="font-display text-lg font-bold tracking-tight lg:text-xl">
                    {dept.number}
                  </span>
                  <span
                    style={{
                      backgroundColor: dept.theme.badgeBg,
                      color: dept.theme.text,
                    }}
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide"
                  >
                    {dept.positions.length}{" "}
                    {dept.positions.length === 1 ? "role" : "roles"}
                  </span>
                </div>

                {/* Vertical department name */}
                <div className="my-auto flex max-h-[185px] items-center justify-center overflow-hidden py-2">
                  <span className="[writing-mode:vertical-rl] rotate-180 text-left text-xs font-semibold leading-snug tracking-wide lg:text-[0.875rem]">
                    {dept.name}
                  </span>
                </div>

                {/* Active indicator (never color alone) */}
                <div className="flex h-3 items-center justify-center">
                  {isSelected ? (
                    <span
                      style={{ backgroundColor: dept.theme.text }}
                      className="h-1.5 w-8 rounded-full"
                    />
                  ) : (
                    <span
                      style={{ backgroundColor: dept.theme.text }}
                      className="h-1.5 w-1.5 rounded-full opacity-35 transition-opacity group-hover:opacity-75"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Decorative African geometric pattern plinth */}
        <div aria-hidden="true" className="relative z-20">
          <div className="flex h-3 w-full overflow-hidden">
            {Array.from({ length: 48 }).map((_, idx) => (
              <span
                key={idx}
                style={{
                  backgroundColor:
                    PATTERN_SWATCHES[idx % PATTERN_SWATCHES.length],
                }}
                className="h-full flex-1"
              />
            ))}
          </div>
          <div className="h-3.5 w-full bg-[#104638]" />
        </div>
      </div>

      {/* Mobile: Compact 2-column rounded-arch cards */}
      <div className="relative md:hidden">
        <div className="grid grid-cols-2 gap-3 p-4">
          {departments.map((dept) => {
            const isSelected = selectedDepartment === dept.name;
            return (
              <button
                key={dept.name}
                type="button"
                onClick={() => onSelectDepartment(dept.name)}
                aria-pressed={isSelected}
                style={{
                  backgroundColor: dept.theme.bg,
                  color: dept.theme.text,
                }}
                className={`flex min-h-[104px] flex-col justify-between rounded-t-2xl rounded-b-lg p-3.5 text-left transition-transform duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123D37] ${
                  isSelected
                    ? "-translate-y-1 shadow-md ring-3 ring-[#123D37]/35 motion-reduce:translate-y-0"
                    : "active:scale-[0.98]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold">
                    {dept.number}
                  </span>
                  <span
                    style={{
                      backgroundColor: dept.theme.badgeBg,
                      color: dept.theme.text,
                    }}
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  >
                    {dept.positions.length}{" "}
                    {dept.positions.length === 1 ? "role" : "roles"}
                  </span>
                </div>

                <div className="mt-3 flex items-end justify-between gap-2">
                  <span className="text-xs font-semibold leading-snug">
                    {dept.name}
                  </span>
                  {isSelected && (
                    <span
                      style={{ backgroundColor: dept.theme.text }}
                      className="mb-0.5 h-2 w-2 shrink-0 rounded-full"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Mobile geometric plinth */}
        <div aria-hidden="true">
          <div className="flex h-2.5 w-full overflow-hidden">
            {Array.from({ length: 24 }).map((_, idx) => (
              <span
                key={idx}
                style={{
                  backgroundColor:
                    PATTERN_SWATCHES[idx % PATTERN_SWATCHES.length],
                }}
                className="h-full flex-1"
              />
            ))}
          </div>
          <div className="h-2.5 w-full bg-[#104638]" />
        </div>
      </div>
    </section>
  );
}
