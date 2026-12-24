"use client";

import Image from "next/image";
import React, { useEffect, useState } from "react";
import { PORTFOLIO_PROJECTS } from "../data/siteData";
import type { PortfolioProject, ProjectCategory } from "../types";
import { ArrowRightIcon, ArrowUpRightIcon, CloseIcon } from "./Icons";

interface PortfolioSectionProps {
  onSelectTopic: (topic: string) => void;
}

const CATEGORIES: ProjectCategory[] = [
  "All",
  "RAG Systems",
  "AI Products",
  "Enterprise",
  "Infrastructure",
];

export function PortfolioSection({ onSelectTopic }: PortfolioSectionProps) {
  const [category, setCategory] = useState<ProjectCategory>("All");
  const [selectedProject, setSelectedProject] =
    useState<PortfolioProject | null>(null);

  useEffect(() => {
    if (!selectedProject) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProject(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedProject]);

  const filteredProjects =
    category === "All"
      ? PORTFOLIO_PROJECTS
      : PORTFOLIO_PROJECTS.filter((p) => p.category === category);

  return (
    <section
      id="portfolio"
      className="border-b border-[#e2e8f0] bg-white py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[660px]">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-[#1d4ed8]">
              05 — Projects / Portfolio
            </p>
            <h2 className="mt-3 text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0b1120] sm:text-[42px]">
              Production systems shipped with measurable outcomes.
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter Portfolio Projects"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[#e2e8f0]"
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  data-active={active}
                  onClick={() => setCategory(cat)}
                  className={`z3-tab-underline whitespace-nowrap text-[13.5px] font-semibold ${
                    active
                      ? "text-[#0b1120]"
                      : "text-[#64748b] hover:text-[#0b1120]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-12 grid gap-8 md:grid-cols-2">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-[#fafbfc] transition duration-200 hover:-translate-y-0.5 hover:border-[#cbd5e1] hover:bg-white hover:shadow-[0_24px_44px_-26px_rgba(11,17,32,0.22)]"
            >
              <button
                type="button"
                onClick={() => setSelectedProject(project)}
                className="relative block aspect-[16/9] w-full overflow-hidden bg-[#f1f5f9] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d4ed8]"
              >
                <Image
                  src={project.image}
                  alt={project.imageAlt}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition duration-500 group-hover:scale-[1.03]"
                />
                <span className="absolute left-4 top-4 rounded-full border border-white/60 bg-white/90 px-3 py-1 font-mono text-[11px] font-semibold text-[#0b1120] backdrop-blur-sm">
                  {project.category}
                </span>
                <span className="absolute right-4 top-4 rounded-full bg-[#0b1120]/80 px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-sm">
                  {project.year}
                </span>
              </button>

              <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <div className="font-mono text-[11.5px] font-medium text-[#1d4ed8]">
                    {project.client}
                  </div>
                  <h3 className="mt-1.5 text-[22px] font-bold tracking-[-0.025em] text-[#0b1120]">
                    {project.title}
                  </h3>
                  <p className="mt-2.5 text-[14.5px] leading-[1.66] text-[#475569]">
                    {project.summary}
                  </p>
                </div>

                <div>
                  <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#e2e8f0] pt-5">
                    {project.outcomes.map((outcome) => (
                      <div key={outcome.label}>
                        <div className="font-mono text-[18px] font-semibold text-[#0b1120] sm:text-[20px]">
                          {outcome.value}
                        </div>
                        <div className="mt-0.5 text-[11.5px] leading-tight text-[#64748b]">
                          {outcome.label}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {project.stack.slice(0, 3).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-[#eef2f6] px-2 py-0.5 font-mono text-[11px] text-[#334155]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="z3-inline-underline text-[13.5px] font-semibold text-[#0b1120] hover:text-[#1d4ed8]"
                    >
                      <span>View case study</span>
                      <ArrowUpRightIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Case Study Detail Modal */}
      {selectedProject ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="z3-case-study-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1120]/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-[780px] overflow-y-auto rounded-2xl border border-[#e2e8f0] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/8] w-full overflow-hidden bg-[#f1f5f9]">
              <Image
                src={selectedProject.image}
                alt={selectedProject.imageAlt}
                fill
                sizes="780px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close case study"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#0b1120] shadow-md transition hover:bg-white"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11.5px]">
                <span className="rounded-full bg-[#eff6ff] px-3 py-1 font-semibold text-[#1d4ed8]">
                  {selectedProject.category}
                </span>
                <span className="text-[#64748b]">{selectedProject.client}</span>
                <span className="text-slate-300">•</span>
                <span className="text-[#64748b]">{selectedProject.year}</span>
              </div>

              <h3
                id="z3-case-study-title"
                className="mt-3 text-[26px] font-extrabold tracking-[-0.025em] text-[#0b1120]"
              >
                {selectedProject.title}
              </h3>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="rounded-xl border border-[#e2e8f0] bg-[#fafbfc] p-4">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    The Challenge
                  </div>
                  <p className="mt-2 text-[14px] leading-[1.65] text-[#334155]">
                    {selectedProject.challenge}
                  </p>
                </div>
                <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff]/60 p-4">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1d4ed8]">
                    Z3 Solution
                  </div>
                  <p className="mt-2 text-[14px] leading-[1.65] text-[#1e293b]">
                    {selectedProject.solution}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-4 border-y border-[#e2e8f0] py-5">
                {selectedProject.outcomes.map((o) => (
                  <div key={o.label}>
                    <div className="font-mono text-[22px] font-semibold text-[#0b1120]">
                      {o.value}
                    </div>
                    <div className="text-[12px] text-[#64748b]">{o.label}</div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {selectedProject.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-md border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-1 font-mono text-[11.5px] text-[#334155]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const topic = `Similar project to ${selectedProject.title}`;
                    setSelectedProject(null);
                    onSelectTopic(topic);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0b1120] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#1d4ed8]"
                >
                  <span>Build something similar</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
