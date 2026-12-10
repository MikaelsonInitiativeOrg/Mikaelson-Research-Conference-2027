"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { DepartmentPillars } from "@/components/department-pillars";
import { buildDepartments } from "@/lib/recruitment/departments";
import {
  formatDeadline,
  isDeadlinePassed,
  type RecruitmentPosition,
} from "@/lib/recruitment/positions";

export function RecruitmentPositionsList({
  positions,
}: {
  positions: RecruitmentPosition[];
}) {
  const [department, setDepartment] = useState<string>("all");
  const resultsRef = useRef<HTMLDivElement>(null);

  function handleSelectDepartment(nextDepartment: string) {
    setDepartment(nextDepartment);
    if (nextDepartment === "all") return;

    requestAnimationFrame(() => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      resultsRef.current?.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  }

  const departments = useMemo(
    () =>
      buildDepartments(
        positions,
        (pos) => pos.status !== "open" || isDeadlinePassed(pos.deadline),
      ),
    [positions],
  );

  const activeDepartment = useMemo(
    () => departments.find((d) => d.name === department) ?? null,
    [departments, department],
  );

  const filtered = useMemo(() => {
    if (department === "all") return positions;
    return positions.filter((p) => p.department === department);
  }, [positions, department]);

  return (
    <div className="space-y-10">
      <DepartmentPillars
        departments={departments}
        selectedDepartment={department}
        totalPositions={positions.length}
        onSelectDepartment={handleSelectDepartment}
      />

      {/* Dedicated department reveal section */}
      <div
        ref={resultsRef}
        key={department}
        aria-live="polite"
        className="rise scroll-mt-24 space-y-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-teal/15 pb-4">
          <div className="flex items-center gap-3">
            {activeDepartment && (
              <span
                aria-hidden="true"
                style={{ backgroundColor: activeDepartment.theme.bg }}
                className="h-8 w-2 rounded-full"
              />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-lagoon">
                {activeDepartment ? "Selected Department" : "Open Positions"}
              </p>
              <h2 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-teal sm:text-3xl">
                {activeDepartment
                  ? `${activeDepartment.number} — ${activeDepartment.name}`
                  : "All Departments"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-ink-muted">
              {filtered.length} {filtered.length === 1 ? "position" : "positions"}
            </span>
            {activeDepartment && (
              <button
                type="button"
                onClick={() => setDepartment("all")}
                className="rounded-full border border-teal/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal transition-colors hover:border-teal hover:bg-teal/5"
              >
                Show all departments
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-teal/15 bg-white p-8 text-center text-ink-muted">
            No positions are currently listed in this department.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filtered.map((pos) => {
              const closed =
                pos.status !== "open" || isDeadlinePassed(pos.deadline);
              const deptMeta = departments.find(
                (d) => d.name === pos.department,
              );

              return (
                <article
                  key={pos.slug}
                  className="flex flex-col justify-between rounded-2xl border border-teal/15 bg-white p-6 shadow-xs transition-shadow hover:shadow-md sm:p-7"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-lagoon">
                        {deptMeta && (
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: deptMeta.theme.bg }}
                            className="h-2.5 w-2.5 rounded-full"
                          />
                        )}
                        {pos.department}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${closed
                          ? "bg-teal/10 text-ink-muted"
                          : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20"
                          }`}
                      >
                        {closed ? "Closed" : "Open"}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-teal">
                      <Link
                        href={`/recruitment/${pos.slug}`}
                        className="transition-colors hover:text-lagoon"
                      >
                        {pos.title}
                      </Link>
                    </h3>

                    <p className="mt-1 text-xs text-ink-muted">
                      Reports to: {pos.reportsTo || "Conference Leadership"} ·
                      Deadline: {formatDeadline(pos.deadline)}
                    </p>

                    <p className="mt-4 text-sm leading-relaxed text-ink/85">
                      {pos.shortDescription}
                    </p>

                    {pos.responsibilities.length > 0 && (
                      <div className="mt-5">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                          Key Responsibilities
                        </h4>
                        <ul className="mt-2 space-y-1.5 text-sm text-ink/80">
                          {pos.responsibilities.slice(0, 3).map((item, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lagoon" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {pos.qualifications.length > 0 && (
                      <div className="mt-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                          Required Qualifications
                        </h4>
                        <ul className="mt-2 space-y-1.5 text-sm text-ink/80">
                          {pos.qualifications.slice(0, 2).map((item, idx) => (
                            <li key={idx} className="flex gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal/40" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-teal/10 pt-5">
                    <Link
                      href={`/recruitment/${pos.slug}`}
                      className="inline-flex items-center justify-center rounded-md border border-teal/25 bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-teal/5"
                    >
                      View Details
                    </Link>
                    {!closed && (
                      <Link
                        href={`/recruitment/${pos.slug}/apply`}
                        className="inline-flex items-center justify-center rounded-md bg-teal px-4 py-2 text-sm font-medium text-parchment transition-colors hover:bg-teal/90"
                      >
                        Apply Now
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
