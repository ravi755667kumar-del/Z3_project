"use client";

import React, { useEffect, useState } from "react";
import { CAREER_ROLES } from "../data/siteData";
import type { CareerRole, JobDepartment } from "../types";
import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  MapPinIcon,
} from "./Icons";

interface CareersSectionProps {
  onNotify: (title: string, message: string) => void;
}

const DEPARTMENTS: JobDepartment[] = [
  "All",
  "Engineering",
  "AI & ML",
  "Product",
  "Design",
];

const PERKS = [
  "High-ownership startup equity from day one",
  "Flexible remote-first schedule & deep work blocks",
  "Top-spec laptop, monitor & home office stipend",
  "Annual learning, research paper & conference budget",
];

export function CareersSection({ onNotify }: CareersSectionProps) {
  const [department, setDepartment] = useState<JobDepartment>("All");
  const [selectedRole, setSelectedRole] = useState<CareerRole | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!selectedRole) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedRole(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selectedRole]);

  const filteredRoles =
    department === "All"
      ? CAREER_ROLES
      : CAREER_ROLES.filter((role) => role.department === department);

  const openModal = (role: CareerRole) => {
    setSelectedRole(role);
    setFormError("");
  };

  const handleApply = (event: React.FormEvent) => {
    event.preventDefault();
    if (!fullName.trim() || !email.trim() || !email.includes("@")) {
      setFormError("Please enter your full name and a valid email address.");
      return;
    }

    const roleTitle = selectedRole?.title ?? "Z3 role";
    setSelectedRole(null);
    setFullName("");
    setEmail("");
    setPortfolioUrl("");
    setResumeName("");
    setNote("");
    setFormError("");

    onNotify(
      "Application received",
      `Thanks for applying for ${roleTitle}. Our hiring team will follow up within 2 business days.`
    );
  };

  return (
    <section
      id="careers"
      className="border-b border-[#e2e8f0] bg-[#f4f6fa] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left Sticky Header & Culture */}
          <div className="lg:col-span-4">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-[#1d4ed8]">
              06 — Careers
            </p>
            <h2 className="mt-3 text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0b1120] sm:text-[40px]">
              Build dependable AI systems with curious peers.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.7] text-[#475569]">
              We hire small, high-trust teams who care deeply about clean
              systems, honest evaluation, and crisp craft. No bloated layers —
              your code reaches customers in weeks.
            </p>

            <ul className="mt-8 space-y-3 border-t border-[#cbd5e1] pt-6">
              {PERKS.map((perk) => (
                <li
                  key={perk}
                  className="flex items-start gap-2.5 text-[14px] text-[#1e293b]"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#1d4ed8] shadow-xs">
                    <CheckIcon className="h-3.5 w-3.5" />
                  </span>
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Open Roles List */}
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#cbd5e1]">
              <div
                role="tablist"
                aria-label="Filter Open Roles by Department"
                className="flex flex-wrap items-center gap-x-6 gap-y-2"
              >
                {DEPARTMENTS.map((dept) => {
                  const active = department === dept;
                  return (
                    <button
                      key={dept}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      data-active={active}
                      onClick={() => setDepartment(dept)}
                      className={`z3-tab-underline whitespace-nowrap text-[14px] font-semibold ${
                        active
                          ? "text-[#0b1120]"
                          : "text-[#64748b] hover:text-[#0b1120]"
                      }`}
                    >
                      {dept}
                    </button>
                  );
                })}
              </div>
              <span className="pb-3 font-mono text-[12px] text-[#64748b]">
                {filteredRoles.length} open role{filteredRoles.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="mt-6 space-y-4">
              {filteredRoles.map((role) => (
                <article
                  key={role.id}
                  className="flex flex-col justify-between gap-5 rounded-2xl border border-[#e2e8f0] bg-white p-6 transition duration-200 hover:border-[#cbd5e1] hover:shadow-[0_16px_34px_-22px_rgba(11,17,32,0.18)] sm:flex-row sm:items-center"
                >
                  <div className="max-w-[560px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#eff6ff] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#1d4ed8]">
                        {role.department}
                      </span>
                      <span className="font-mono text-[11.5px] text-[#64748b]">
                        {role.experience}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="font-mono text-[11.5px] font-medium text-[#0f172a]">
                        {role.compensation}
                      </span>
                    </div>

                    <h3 className="mt-2 text-[19px] font-bold tracking-[-0.02em] text-[#0b1120]">
                      {role.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-[#475569]">
                      {role.summary}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-4 text-[12.5px] text-[#64748b]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPinIcon className="h-3.5 w-3.5" />
                        {role.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <ClockIcon className="h-3.5 w-3.5" />
                        {role.type}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openModal(role)}
                    className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#0b1120] bg-[#0b1120] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:border-[#1d4ed8] hover:bg-[#1d4ed8]"
                  >
                    <span>Apply Now</span>
                    <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Role Application Modal */}
      {selectedRole ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="z3-apply-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1120]/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedRole(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-[640px] overflow-y-auto rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#e2e8f0] pb-3.5">
              <div>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1d4ed8]">
                  {selectedRole.department} • {selectedRole.location}
                </span>
                <h3
                  id="z3-apply-title"
                  className="mt-1 text-[21px] font-extrabold tracking-[-0.02em] text-[#0b1120]"
                >
                  {selectedRole.title}
                </h3>
                <p className="mt-0.5 font-mono text-[12px] text-[#64748b]">
                  {selectedRole.compensation} · {selectedRole.experience}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRole(null)}
                aria-label="Close application modal"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e2e8f0] text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0b1120]"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3.5 grid gap-3.5 sm:grid-cols-2">
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                  What you&apos;ll do
                </h4>
                <ul className="mt-1.5 space-y-1 text-[12px] leading-snug text-[#334155]">
                  {selectedRole.responsibilities.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="text-[#1d4ed8]">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
                  What helps
                </h4>
                <ul className="mt-1.5 space-y-1 text-[12px] leading-snug text-[#334155]">
                  {selectedRole.requirements.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="text-[#059669]">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <form onSubmit={handleApply} className="mt-4 space-y-3 border-t border-[#e2e8f0] pt-4">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[12px] font-semibold text-[#1e293b]">
                    Full Name *
                  </span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priya Sharma"
                    className="mt-1 w-full rounded-xl border border-[#cbd5e1] bg-[#fafbfc] px-3.5 py-2 text-[13.5px] text-[#0b1120] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-semibold text-[#1e293b]">
                    Email Address *
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priya@example.com"
                    className="mt-1 w-full rounded-xl border border-[#cbd5e1] bg-[#fafbfc] px-3.5 py-2 text-[13.5px] text-[#0b1120] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[12px] font-semibold text-[#1e293b]">
                    Portfolio / GitHub / LinkedIn
                  </span>
                  <input
                    type="url"
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="mt-1 w-full rounded-xl border border-[#cbd5e1] bg-[#fafbfc] px-3.5 py-2 text-[13.5px] text-[#0b1120] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[12px] font-semibold text-[#1e293b]">
                    Resume / CV (PDF)
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) =>
                      setResumeName(e.target.files?.[0]?.name ?? "")
                    }
                    className="mt-1 w-full rounded-xl border border-dashed border-[#cbd5e1] bg-[#fafbfc] px-3 py-1.5 text-[12px] text-[#475569] file:mr-3 file:rounded-md file:border-0 file:bg-[#eff6ff] file:px-2.5 file:py-1 file:text-[11.5px] file:font-semibold file:text-[#1d4ed8]"
                  />
                  {resumeName ? (
                    <span className="mt-1 block font-mono text-[11px] text-[#059669]">
                      Attached: {resumeName}
                    </span>
                  ) : null}
                </label>
              </div>

              <label className="block">
                <span className="text-[12px] font-semibold text-[#1e293b]">
                  Brief Note
                </span>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Share one project you're proud of..."
                  className="mt-1 w-full rounded-xl border border-[#cbd5e1] bg-[#fafbfc] px-3.5 py-2 text-[13.5px] text-[#0b1120] focus:border-[#1d4ed8] focus:bg-white focus:outline-none"
                />
              </label>

              {formError ? (
                <p className="text-[12.5px] font-medium text-red-600">{formError}</p>
              ) : null}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedRole(null)}
                  className="rounded-xl px-4 py-2 text-[13.5px] font-semibold text-[#475569] hover:bg-[#f1f5f9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1d4ed8] px-5 py-2 text-[13.5px] font-semibold text-white transition hover:bg-[#1e40af]"
                >
                  <span>Submit Application</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
