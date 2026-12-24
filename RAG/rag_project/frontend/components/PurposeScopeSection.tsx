"use client";

import React, { useState } from "react";
import { PURPOSE_PILLARS, SCOPE_DOMAINS } from "../data/siteData";
import { ArrowRightIcon, CheckIcon, FeatureIcon } from "./Icons";

interface PurposeScopeSectionProps {
  onSelectTopic: (topic: string) => void;
}

export function PurposeScopeSection({ onSelectTopic }: PurposeScopeSectionProps) {
  const [activeScopeId, setActiveScopeId] = useState<string>(SCOPE_DOMAINS[0].id);

  const activeScope =
    SCOPE_DOMAINS.find((item) => item.id === activeScopeId) ?? SCOPE_DOMAINS[0];

  return (
    <>
      {/* 01 — PURPOSE */}
      <section
        id="purpose"
        className="border-b border-[#e2e8f0] bg-white py-20 lg:py-28"
      >
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-[#1d4ed8]">
                01 — Purpose
              </p>
              <h2 className="mt-3 text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0b1120] sm:text-[42px]">
                Make enterprise knowledge instant, honest, and accountable.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-[15.5px] leading-[1.7] text-[#475569]">
                Most AI initiatives stall because answers cannot be audited. Z3
                exists to bridge fast startup execution with engineering-grade
                grounding — so every decision made with AI stands up to scrutiny.
              </p>
            </div>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PURPOSE_PILLARS.map((pillar) => (
              <article
                key={pillar.index}
                className="group flex flex-col justify-between rounded-2xl border border-[#e2e8f0] bg-[#fafbfc] p-6 transition duration-200 hover:-translate-y-0.5 hover:border-[#cbd5e1] hover:bg-white hover:shadow-[0_18px_36px_-22px_rgba(11,17,32,0.18)]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#e2e8f0] bg-white text-[#1d4ed8] transition group-hover:border-[#1d4ed8]/30 group-hover:bg-[#eff6ff]">
                      <FeatureIcon name={pillar.icon} className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[12px] font-medium text-slate-400">
                      {pillar.index}
                    </span>
                  </div>

                  <h3 className="mt-6 text-[18px] font-bold tracking-[-0.02em] text-[#0b1120]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-[1.65] text-[#475569]">
                    {pillar.description}
                  </p>
                </div>

                <div className="mt-8 border-t border-[#e2e8f0] pt-4">
                  <div className="font-mono text-[22px] font-semibold tracking-[-0.02em] text-[#0b1120]">
                    {pillar.metric}
                  </div>
                  <div className="mt-0.5 text-[12px] font-medium text-[#64748b]">
                    {pillar.metricLabel}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 02 — SCOPE */}
      <section
        id="scope"
        className="border-b border-[#e2e8f0] bg-[#f4f6fa] py-20 lg:py-28"
      >
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
          <div className="max-w-[720px]">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-[#1d4ed8]">
              02 — Scope
            </p>
            <h2 className="mt-3 text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0b1120] sm:text-[42px]">
              Clear engineering scope from raw documents to production SLAs.
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.7] text-[#475569]">
              Inspect each delivery pillar to see exactly what Z3 owns, which
              platforms connect natively, and how boundaries are set before kickoff.
            </p>
          </div>

          {/* Interactive Underline Scope Selector */}
          <div
            role="tablist"
            aria-label="Z3 Delivery Scope Domains"
            className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-b border-[#cbd5e1]"
          >
            {SCOPE_DOMAINS.map((domain) => {
              const isActive = domain.id === activeScope.id;
              return (
                <button
                  key={domain.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  data-active={isActive}
                  onClick={() => setActiveScopeId(domain.id)}
                  className={`z3-tab-underline text-[14.5px] font-semibold ${
                    isActive
                      ? "text-[#0b1120]"
                      : "text-[#64748b] hover:text-[#0b1120]"
                  }`}
                >
                  {domain.label}
                </button>
              );
            })}
          </div>

          {/* Active Scope Panel */}
          <div className="mt-8 grid gap-8 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(11,17,32,0.16)] sm:p-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#eff6ff] px-3 py-1 font-mono text-[11px] font-semibold text-[#1d4ed8]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1d4ed8]" />
                  {activeScope.sla}
                </span>

                <h3 className="mt-4 text-[26px] font-bold tracking-[-0.025em] text-[#0b1120]">
                  {activeScope.label}
                </h3>

                <p className="mt-3 text-[15px] leading-[1.7] text-[#475569]">
                  {activeScope.summary}
                </p>

                <div className="mt-6 rounded-xl border border-[#e2e8f0] bg-[#fafbfc] p-4">
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Scope Boundary Note
                  </div>
                  <p className="mt-1.5 text-[13px] leading-[1.6] text-[#475569]">
                    {activeScope.boundaryNote}
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => onSelectTopic(`Scope review: ${activeScope.label}`)}
                  className="z3-inline-underline text-[14px] font-semibold text-[#1d4ed8]"
                >
                  <span>Request scope walkthrough</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-8 lg:col-span-7 lg:border-l lg:border-[#e2e8f0] lg:pl-10">
              <div>
                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Included Deliverables
                </h4>
                <ul className="mt-4 space-y-3.5">
                  {activeScope.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-[14.5px] leading-[1.6] text-[#1e293b]"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
                        <CheckIcon className="h-3.5 w-3.5" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Supported Platforms &amp; Connectors
                </h4>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {activeScope.integrations.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 font-mono text-[12px] font-medium text-[#334155]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
