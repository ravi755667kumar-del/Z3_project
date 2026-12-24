"use client";

import React, { useState } from "react";
import { OFFERINGS } from "../data/siteData";
import { ArrowRightIcon, CheckIcon, FeatureIcon } from "./Icons";

interface ServicesSectionProps {
  onSelectTopic: (topic: string) => void;
}

type OfferingFilter = "all" | "service" | "product";

export function ServicesSection({ onSelectTopic }: ServicesSectionProps) {
  const [filter, setFilter] = useState<OfferingFilter>("all");

  const visibleOfferings =
    filter === "all"
      ? OFFERINGS
      : OFFERINGS.filter((item) => item.kind === filter);

  return (
    <section
      id="services"
      className="border-b border-[#e2e8f0] bg-[#f4f6fa] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[680px]">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-[#1d4ed8]">
              04 — Our Services / Products
            </p>
            <h2 className="mt-3 text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0b1120] sm:text-[42px]">
              Advisory speed paired with flagship software products.
            </h2>
          </div>

          {/* Underline Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter Services and Products"
            className="flex items-center gap-7 border-b border-[#cbd5e1]"
          >
            {(
              [
                { id: "all", label: "All Offerings" },
                { id: "service", label: "Services (4)" },
                { id: "product", label: "Products (4)" },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  data-active={active}
                  onClick={() => setFilter(tab.id)}
                  className={`z3-tab-underline whitespace-nowrap text-[14px] font-semibold ${
                    active
                      ? "text-[#0b1120]"
                      : "text-[#64748b] hover:text-[#0b1120]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {visibleOfferings.map((item) => {
            const isProduct = item.kind === "product";
            return (
              <article
                key={item.id}
                className={`group flex flex-col justify-between rounded-2xl border p-6 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_rgba(11,17,32,0.2)] ${
                  isProduct
                    ? "border-[#cbd5e1] bg-[#0b1120] text-white"
                    : "border-[#e2e8f0] bg-white text-[#0b1120]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        isProduct
                          ? "bg-[#1d4ed8]/25 text-[#93c5fd]"
                          : "bg-[#eff6ff] text-[#1d4ed8]"
                      }`}
                    >
                      <FeatureIcon name={item.icon} className="h-5 w-5" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wide ${
                        isProduct
                          ? "bg-white/10 text-blue-200"
                          : "bg-[#f1f5f9] text-[#475569]"
                      }`}
                    >
                      {isProduct ? "Product" : "Service"}
                    </span>
                  </div>

                  <p
                    className={`mt-5 font-mono text-[11px] font-medium ${
                      isProduct ? "text-[#60a5fa]" : "text-[#1d4ed8]"
                    }`}
                  >
                    {item.tag}
                  </p>
                  <h3 className="mt-1 text-[20px] font-bold tracking-[-0.02em]">
                    {item.title}
                  </h3>
                  <p
                    className={`mt-0.5 text-[13px] font-medium ${
                      isProduct ? "text-slate-400" : "text-[#64748b]"
                    }`}
                  >
                    {item.subtitle}
                  </p>

                  <p
                    className={`mt-3.5 text-[13.5px] leading-[1.65] ${
                      isProduct ? "text-slate-300" : "text-[#475569]"
                    }`}
                  >
                    {item.description}
                  </p>

                  <ul className="mt-5 space-y-2.5">
                    {item.features.map((feat) => (
                      <li
                        key={feat}
                        className={`flex items-start gap-2.5 text-[12.5px] leading-snug ${
                          isProduct ? "text-slate-200" : "text-[#334155]"
                        }`}
                      >
                        <CheckIcon
                          className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                            isProduct ? "text-[#34d399]" : "text-[#059669]"
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className={`mt-7 flex items-center justify-between border-t pt-4 ${
                    isProduct ? "border-slate-800" : "border-[#e2e8f0]"
                  }`}
                >
                  <span
                    className={`font-mono text-[11.5px] font-medium ${
                      isProduct ? "text-slate-300" : "text-[#64748b]"
                    }`}
                  >
                    {item.metric}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectTopic(
                        `${isProduct ? "Product demo" : "Service inquiry"}: ${item.title}`
                      )
                    }
                    className={`z3-inline-underline text-[12.5px] font-semibold ${
                      isProduct
                        ? "text-[#93c5fd] hover:text-white"
                        : "text-[#1d4ed8] hover:text-[#0b1120]"
                    }`}
                  >
                    <span>{isProduct ? "Demo" : "Inquire"}</span>
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
