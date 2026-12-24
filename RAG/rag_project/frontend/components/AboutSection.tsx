import Image from "next/image";
import React from "react";
import { ABOUT_STATS, LEADERSHIP_TEAM } from "../data/siteData";

export function AboutSection() {
  return (
    <section
      id="about"
      className="border-b border-[#e2e8f0] bg-white py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Editorial Studio Photograph */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-[#e2e8f0] bg-[#f1f5f9] shadow-[0_24px_48px_-28px_rgba(11,17,32,0.28)]">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/images/z3-studio-workspace.jpg"
                  alt="Z3 engineers collaborating beside a sleek aluminum laptop inside a daylight studio"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="flex items-center justify-between border-t border-[#e2e8f0] bg-white px-5 py-3.5">
                <div>
                  <div className="text-[13px] font-bold text-[#0b1120]">
                    Z3 Engineering Studio
                  </div>
                  <div className="font-mono text-[11px] text-[#64748b]">
                    Bengaluru • London • Remote-First
                  </div>
                </div>
                <span className="rounded-full bg-[#eff6ff] px-3 py-1 font-mono text-[11px] font-semibold text-[#1d4ed8]">
                  Est. 2023
                </span>
              </div>
            </div>
          </div>

          {/* About Narrative */}
          <div className="lg:col-span-6">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-[#1d4ed8]">
              03 — About Us
            </p>
            <h2 className="mt-3 text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0b1120] sm:text-[42px]">
              Engineers obsessed with precision search and calm software.
            </h2>
            <p className="mt-5 text-[15.5px] leading-[1.72] text-[#475569]">
              Z3 was founded by search infrastructure and applied ML engineers
              who watched promising AI prototypes fail the moment they met real
              enterprise documents, permissions, and compliance audits.
            </p>
            <p className="mt-4 text-[15.5px] leading-[1.72] text-[#475569]">
              Today we operate as a tight, senior product startup — combining
              our modular Z3 platform suite with hands-on delivery teams that
              embed directly with clients across fintech, healthcare, and cloud
              infrastructure.
            </p>

            {/* Company Stats */}
            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#e2e8f0] pt-8 sm:grid-cols-4">
              {ABOUT_STATS.map((stat) => (
                <div key={stat.label}>
                  <div className="font-mono text-[24px] font-semibold tracking-[-0.03em] text-[#0b1120]">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-[13px] font-semibold text-[#1e293b]">
                    {stat.label}
                  </div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-[#64748b]">
                    {stat.detail}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Leadership Strip */}
        <div className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e2e8f0] pb-4">
            <h3 className="text-[20px] font-bold tracking-[-0.02em] text-[#0b1120]">
              Leadership Team
            </h3>
            <p className="font-mono text-[12px] text-[#64748b]">
              Hands-on builders leading every deployment
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {LEADERSHIP_TEAM.map((member) => (
              <div
                key={member.name}
                className="rounded-2xl border border-[#e2e8f0] bg-[#fafbfc] p-5 transition hover:border-[#cbd5e1] hover:bg-white"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${member.accent} font-mono text-[14px] font-semibold text-white shadow-sm`}
                >
                  {member.initials}
                </div>
                <h4 className="mt-4 text-[16px] font-bold text-[#0b1120]">
                  {member.name}
                </h4>
                <p className="font-mono text-[11.5px] font-medium text-[#1d4ed8]">
                  {member.role}
                </p>
                <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#475569]">
                  {member.bio}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
