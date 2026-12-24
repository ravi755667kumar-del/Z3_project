"use client";

import React, { useState } from "react";
import { ArrowRightIcon, CheckIcon, ClockIcon, MailIcon, MapPinIcon } from "./Icons";

interface ContactSectionProps {
  topic: string;
  onTopicChange: (topic: string) => void;
  onNotify: (title: string, message: string) => void;
}

const TOPICS = [
  "Custom RAG Pilot (6 weeks)",
  "Product Demo (Z3 Retrieve / Studio)",
  "Enterprise Security & Scope Review",
  "Partnership or Advisory",
  "General Inquiry",
];

export function ContactSection({
  topic,
  onTopicChange,
  onNotify,
}: ContactSectionProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !email.includes("@") || !message.trim()) {
      setError("Please fill in your name, a valid email, and a short message.");
      return;
    }

    setError("");
    setSubmitted(true);
    onNotify(
      "Message sent to Z3",
      `Thanks ${name.trim()} — our team will reply to ${email.trim()} within 24 hours.`
    );
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setCompany("");
    setMessage("");
    onTopicChange(TOPICS[0]);
    setSubmitted(false);
  };

  return (
    <section id="contact" className="bg-white py-20 lg:py-28">
      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Left Studio Details */}
          <div className="lg:col-span-5">
            <p className="font-mono text-[12px] font-semibold uppercase tracking-[0.18em] text-[#1d4ed8]">
              07 — Contact Us
            </p>
            <h2 className="mt-3 text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#0b1120] sm:text-[42px]">
              Start a conversation with our engineering leads.
            </h2>
            <p className="mt-4 text-[15.5px] leading-[1.7] text-[#475569]">
              Tell us about the documents, workflows, or AI product you want to
              ship. You&apos;ll talk directly with an architect who builds RAG
              systems every day — no sales scripts.
            </p>

            <div className="mt-10 space-y-5 border-t border-[#e2e8f0] pt-8">
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#1d4ed8]">
                  <MailIcon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                    Direct Email
                  </div>
                  <a
                    href="mailto:hello@z3labs.ai"
                    className="z3-inline-underline mt-0.5 text-[15px] font-semibold text-[#0b1120] hover:text-[#1d4ed8]"
                  >
                    hello@z3labs.ai
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eff6ff] text-[#1d4ed8]">
                  <MapPinIcon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                    Studios
                  </div>
                  <div className="mt-0.5 text-[15px] font-semibold text-[#0b1120]">
                    Bengaluru · London · Remote Worldwide
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
                  <ClockIcon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
                    Response SLA
                  </div>
                  <div className="mt-0.5 text-[15px] font-semibold text-[#0b1120]">
                    Under 1 business day (Mon–Fri)
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#e2e8f0] bg-[#fafbfc] p-6 shadow-[0_18px_40px_-28px_rgba(11,17,32,0.18)] sm:p-9">
              {submitted ? (
                <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#059669]">
                    <CheckIcon className="h-7 w-7" />
                  </span>
                  <h3 className="mt-5 text-[24px] font-bold tracking-[-0.02em] text-[#0b1120]">
                    Inquiry received
                  </h3>
                  <p className="mt-2 max-w-[400px] text-[15px] leading-relaxed text-[#475569]">
                    Thanks for reaching out about <span className="font-semibold text-[#0b1120]">{topic}</span>. A Z3 lead will follow up shortly at{" "}
                    <span className="font-mono text-[13.5px] text-[#1d4ed8]">{email}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="mt-7 rounded-xl border border-[#cbd5e1] bg-white px-5 py-2.5 text-[13.5px] font-semibold text-[#0b1120] transition hover:border-[#0b1120]"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-[13px] font-semibold text-[#1e293b]">
                        Your Name *
                      </span>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Verma"
                        className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-white px-4 py-3 text-[14px] text-[#0b1120] transition focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/15"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[13px] font-semibold text-[#1e293b]">
                        Work Email *
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aarav@company.com"
                        className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-white px-4 py-3 text-[14px] text-[#0b1120] transition focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/15"
                      />
                    </label>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-[13px] font-semibold text-[#1e293b]">
                        Company / Team
                      </span>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Northstar Capital"
                        className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-white px-4 py-3 text-[14px] text-[#0b1120] transition focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/15"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[13px] font-semibold text-[#1e293b]">
                        Topic
                      </span>
                      <input
                        list="z3-contact-topics"
                        value={topic}
                        onChange={(e) => onTopicChange(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-white px-4 py-3 text-[14px] text-[#0b1120] transition focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/15"
                      />
                      <datalist id="z3-contact-topics">
                        {TOPICS.map((item) => (
                          <option key={item} value={item} />
                        ))}
                      </datalist>
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-[13px] font-semibold text-[#1e293b]">
                      Project Brief *
                    </span>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your goals, data sources, timeline, or compliance requirements..."
                      className="mt-1.5 w-full rounded-xl border border-[#cbd5e1] bg-white px-4 py-3 text-[14px] text-[#0b1120] transition focus:border-[#1d4ed8] focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/15"
                    />
                  </label>

                  {error ? (
                    <p className="text-[13px] font-medium text-red-600">{error}</p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <span className="font-mono text-[11.5px] text-[#64748b]">
                      Zero spam. NDA available on request.
                    </span>
                    <button
                      type="submit"
                      className="group inline-flex h-12 items-center gap-2.5 rounded-xl bg-[#0b1120] px-7 text-[14px] font-semibold text-white transition hover:bg-[#1d4ed8]"
                    >
                      <span>Send Message</span>
                      <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
