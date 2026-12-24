"use client";

import React, { useState } from "react";
import { NAV_ITEMS } from "../data/siteData";
import type { SectionId } from "../types";
import { ArrowRightIcon } from "./Icons";
import { Z3Logo } from "./Z3Logo";

interface FooterProps {
  onNavigate: (id: SectionId) => void;
  onNotify: (title: string, message: string) => void;
}

export function Footer({ onNavigate, onNotify }: FooterProps) {
  const [email, setEmail] = useState("");

  const handleSubscribe = (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      return;
    }
    onNotify(
      "Subscribed to Z3 Notes",
      `Monthly RAG engineering dispatches will be sent to ${email.trim()}.`
    );
    setEmail("");
  };

  return (
    <footer className="bg-[#0b1120] text-slate-300">
      <div className="mx-auto max-w-[1360px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("home");
              }}
              aria-label="Back to Z3 Home"
            >
              <Z3Logo variant="light" showTagline />
            </a>
            <p className="mt-5 max-w-[340px] text-[14.5px] leading-[1.7] text-slate-400">
              Enterprise retrieval-augmented generation, citation-verified AI
              workspaces, and reliable cloud software engineered for teams that
              demand clarity.
            </p>
            <div className="mt-6 flex items-center gap-2 font-mono text-[11.5px] text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>All Z3 cloud regions operational</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:col-span-4">
            <div>
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Explore
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px]">
                {NAV_ITEMS.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(item.id);
                      }}
                      className="z3-inline-underline text-slate-300 hover:text-white"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Company
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px]">
                {NAV_ITEMS.slice(4).map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(item.id);
                      }}
                      className="z3-inline-underline text-slate-300 hover:text-white"
                    >
                      {item.compactLabel}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              Z3 Engineering Notes
            </h3>
            <p className="mt-3 text-[14px] leading-relaxed text-slate-400">
              Monthly benchmarks on hybrid retrieval, evaluation pipelines, and
              production AI design.
            </p>
            <form
              onSubmit={handleSubscribe}
              className="mt-5 flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0f172a] p-1.5 focus-within:border-[#3b82f6]"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                aria-label="Email for Z3 Engineering Notes"
                className="w-full bg-transparent px-3 py-2 text-[13.5px] text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2563eb] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#3b82f6]"
              >
                <span>Join</span>
                <ArrowRightIcon className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-slate-800/90 pt-7 text-[12.5px] text-slate-400 sm:flex-row sm:items-center">
          <p>© 2026 Z3 Labs. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-6 font-mono text-[11.5px]">
            <span>Privacy Policy</span>
            <span>Security &amp; SOC2</span>
            <span>hello@z3labs.ai</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
