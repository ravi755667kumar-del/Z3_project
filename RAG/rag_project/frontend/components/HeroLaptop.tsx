"use client";

import React, { useRef, useState } from "react";
import { HERO_METRICS, RAG_DEMO_PRESETS } from "../data/siteData";
import type { RagDemoPreset, SectionId } from "../types";
import { ArrowRightIcon, CheckIcon, SearchIcon } from "./Icons";
import { Z3Logo } from "./Z3Logo";

interface HeroLaptopProps {
  onNavigate: (id: SectionId) => void;
}

type ScreenTab = "ask" | "scope" | "metrics";

function buildCustomAnswer(query: string): RagDemoPreset {
  const clean = query.trim();
  const lower = clean.toLowerCase();

  if (lower.includes("price") || lower.includes("cost") || lower.includes("plan")) {
    return {
      id: "custom-cost",
      label: "Custom Query",
      query: clean,
      latencyMs: 129,
      confidence: "99.0%",
      answer:
        "Z3 engagements start with a fixed-scope 6-week pilot covering ingestion, hybrid search, and evaluation [1]. Production licensing scales by indexed document tier inside your own cloud VPC [2] with zero per-seat surcharge [3].",
      citations: [
        { id: 1, source: "Z3_Engagement_Tiers.pdf", section: "§2 Pilots", relevance: "0.97" },
        { id: 2, source: "VPC_Deployment_Guide.md", section: "Sizing", relevance: "0.93" },
        { id: 3, source: "Commercial_FAQ_2026.pdf", section: "p. 3", relevance: "0.90" },
      ],
    };
  }

  if (lower.includes("security") || lower.includes("soc2") || lower.includes("privacy")) {
    return {
      id: "custom-security",
      label: "Custom Query",
      query: clean,
      latencyMs: 118,
      confidence: "99.6%",
      answer:
        "All Z3 pipelines operate with zero external model training retention [1]. Document ACLs sync continuously from Okta or Azure AD [2], and every generated response records an immutable citation audit log [3].",
      citations: [
        { id: 1, source: "Security_Whitepaper_v3.pdf", section: "§1.4", relevance: "0.98" },
        { id: 2, source: "RBAC_Sync_Spec.md", section: "Auth", relevance: "0.96" },
        { id: 3, source: "Audit_Trail_Schema.json", section: "v2.1", relevance: "0.94" },
      ],
    };
  }

  return {
    id: "custom-general",
    label: "Custom Query",
    query: clean,
    latencyMs: 144,
    confidence: "98.9%",
    answer: `Based on Z3's indexed engineering playbook, "${clean}" maps cleanly to a modular RAG pipeline: layout-aware ingestion [1], hybrid dense + BM25 retrieval [2], and inline citation verification backed by automated CI evaluations [3].`,
    citations: [
      { id: 1, source: "Z3_Architecture_Ref.pdf", section: "p. 9 · §2", relevance: "0.95" },
      { id: 2, source: "Hybrid_Retrieval_Bench.md", section: "Table 1", relevance: "0.93" },
      { id: 3, source: "Eval_Playbook_2026.pdf", section: "§5 Gates", relevance: "0.91" },
    ],
  };
}

export function HeroLaptop({ onNavigate }: HeroLaptopProps) {
  const [screenTab, setScreenTab] = useState<ScreenTab>("ask");
  const [activePreset, setActivePreset] = useState<RagDemoPreset>(RAG_DEMO_PRESETS[0]);
  const [activeCitationId, setActiveCitationId] = useState<number>(1);
  const [queryInput, setQueryInput] = useState("");
  const [isRetrieving, setIsRetrieving] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const runDemoQuery = (preset: RagDemoPreset) => {
    setScreenTab("ask");
    setIsRetrieving(true);
    setTimeout(() => {
      setActivePreset(preset);
      setActiveCitationId(1);
      setIsRetrieving(false);
    }, 260);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!queryInput.trim()) return;
    const custom = buildCustomAnswer(queryInput);
    setQueryInput("");
    runDemoQuery(custom);
  };

  const handleFocusDemo = () => {
    setScreenTab("ask");
    inputRef.current?.focus();
    inputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <section
      id="home"
      className="z3-grid-bg relative overflow-hidden border-b border-[#e2e8f0] bg-[#fafbfc]"
    >
      {/* Subtle daylight radial wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-[-8%] h-[560px] w-[560px] rounded-full bg-[#dbeafe]/65 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-160px] left-[-10%] h-[420px] w-[420px] rounded-full bg-[#e2e8f0]/60 blur-[100px]"
      />

      <div className="relative mx-auto grid max-w-[1360px] items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:py-24 xl:py-28">
        {/* LEFT SIDE: Startup Narrative & CTAs */}
        <div className="z3-fade-up flex flex-col items-start lg:col-span-5">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#cbd5e1] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#1e293b] shadow-xs">
            <span className="h-2 w-2 rounded-full bg-[#059669]" />
            <span>Z3 Startup</span>
            <span className="text-slate-300">|</span>
            <span className="font-mono text-[11px] font-medium text-[#1d4ed8]">
              Enterprise RAG &amp; AI
            </span>
          </div>

          <h1 className="text-[40px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#0b1120] sm:text-[50px] xl:text-[58px]">
            Grounded AI,{" "}
            <span className="bg-gradient-to-r from-[#0b1120] via-[#1e3a8a] to-[#2563eb] bg-clip-text text-transparent">
              built to verify.
            </span>
          </h1>

          <p className="mt-6 max-w-[500px] text-[16px] leading-[1.68] text-[#475569] sm:text-[17px]">
            Z3 designs retrieval-augmented generation systems, private knowledge
            products, and cloud-ready AI software so modern teams move fast with
            cited, trustworthy answers.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate("services")}
              className="group inline-flex h-12 items-center gap-2.5 rounded-xl bg-[#0b1120] px-6 text-[14px] font-semibold text-white shadow-[0_14px_28px_-14px_rgba(11,17,32,0.7)] transition hover:bg-[#1e3a8a]"
            >
              <span>Explore Services</span>
              <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={handleFocusDemo}
              className="z3-inline-underline h-12 px-1 text-[14px] font-semibold text-[#0b1120] hover:text-[#1d4ed8]"
            >
              Try live laptop demo
            </button>
          </div>

          {/* Metrics Strip */}
          <div className="mt-12 grid w-full max-w-[490px] grid-cols-3 gap-4 border-t border-[#e2e8f0] pt-6">
            {HERO_METRICS.map((item) => (
              <div key={item.label} className="flex flex-col">
                <span className="font-mono text-[22px] font-semibold tracking-[-0.02em] text-[#0b1120] sm:text-[24px]">
                  {item.value}
                </span>
                <span className="mt-1 text-[12px] font-medium text-[#64748b]">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT SIDE: Startup Laptop Setup with Live Interactive Z3 Console */}
        <div className="z3-fade-up relative lg:col-span-7" style={{ animationDelay: "90ms" }}>
          {/* Floating Status Pill (Top Right) — positioned well above lid chrome */}
          <div className="z3-float-a absolute -top-9 right-1 z-20 hidden items-center gap-2.5 rounded-xl border border-[#e2e8f0] bg-white/95 px-3.5 py-2 shadow-[0_14px_30px_-14px_rgba(11,17,32,0.22)] backdrop-blur sm:flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#eff6ff] text-[#1d4ed8]">
              <CheckIcon className="h-4 w-4" />
            </span>
            <div className="leading-tight">
              <div className="text-[12px] font-bold text-[#0b1120]">Zero Data Retention</div>
              <div className="font-mono text-[10px] text-[#64748b]">VPC Isolated • SOC2</div>
            </div>
          </div>

          {/* Laptop Hardware Stage */}
          <div className="z3-laptop-stage relative mx-auto w-full max-w-[740px] pt-8 pb-6 sm:pt-10">
            {/* Laptop Lid / Bezel */}
            <div className="z3-laptop-lid relative rounded-t-[20px] rounded-b-[6px] border-[8px] border-[#111827] bg-[#0b1120] p-0 sm:border-[11px]">
              {/* Camera Notch */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 z-20 flex h-3.5 w-20 -translate-x-1/2 items-center justify-center rounded-b-md bg-[#111827]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#334155] ring-1 ring-[#1d4ed8]/40" />
              </div>

              {/* Screen Surface */}
              <div className="flex min-h-[380px] flex-col overflow-hidden rounded-[8px] bg-[#0f172a] text-slate-100 sm:min-h-[415px]">
                {/* Window Chrome + Underline Tabs inside Laptop */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 bg-[#0b1120] px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-600" />
                    </div>
                    <Z3Logo variant="light" className="scale-[0.72] origin-left -my-2" />
                    <span className="hidden font-mono text-[10px] text-slate-400 sm:inline">
                      workspace / v3.2
                    </span>
                  </div>

                  {/* Screen Underline Tabs */}
                  <div
                    role="tablist"
                    aria-label="Z3 Laptop Demo Views"
                    className="flex items-center gap-4 text-[11px] font-semibold"
                  >
                    {(
                      [
                        { id: "ask", label: "Ask Z3" },
                        { id: "scope", label: "Scope Map" },
                        { id: "metrics", label: "Metrics" },
                      ] as const
                    ).map((tab) => {
                      const active = screenTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          role="tab"
                          type="button"
                          aria-selected={active}
                          onClick={() => setScreenTab(tab.id)}
                          className={`relative pb-1 transition ${
                            active
                              ? "text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {tab.label}
                          <span
                            className={`absolute inset-x-0 -bottom-[11px] h-[2px] rounded-full bg-[#3b82f6] transition-transform duration-200 ${
                              active ? "scale-x-100" : "scale-x-0"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Screen Body */}
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  {screenTab === "ask" ? (
                    <div className="flex flex-1 flex-col gap-3.5">
                      {/* Preset Prompt Chips */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          Try:
                        </span>
                        {RAG_DEMO_PRESETS.map((preset) => {
                          const selected =
                            activePreset.id === preset.id && !isRetrieving;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => runDemoQuery(preset)}
                              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                                selected
                                  ? "border-[#3b82f6] bg-[#1d4ed8]/25 text-blue-100"
                                  : "border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-500 hover:text-white"
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Search / Query Bar */}
                      <form
                        onSubmit={handleSubmit}
                        className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0b1120] px-3 py-2 focus-within:border-[#3b82f6]"
                      >
                        <SearchIcon className="h-4 w-4 shrink-0 text-slate-400" />
                        <input
                          ref={inputRef}
                          type="text"
                          value={queryInput}
                          onChange={(e) => setQueryInput(e.target.value)}
                          placeholder="Ask Z3 about security, latency, or pricing..."
                          aria-label="Ask Z3 demo query"
                          className="w-full bg-transparent text-[12.5px] text-white placeholder:text-slate-500 focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="shrink-0 rounded-md bg-[#2563eb] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#3b82f6]"
                        >
                          Run
                        </button>
                      </form>

                      {/* Active Grounded Response Card */}
                      <div className="flex flex-1 flex-col justify-between rounded-lg border border-slate-800 bg-slate-900/90 p-3.5">
                        <div>
                          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11.5px] font-semibold text-blue-300">
                              Q: {activePreset.query}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              {isRetrieving
                                ? "Retrieving..."
                                : `${activePreset.latencyMs}ms · ${activePreset.confidence}`}
                            </span>
                          </div>

                          <p
                            className={`text-[12.5px] leading-[1.62] text-slate-200 transition-opacity ${
                              isRetrieving ? "opacity-40" : "opacity-100"
                            }`}
                          >
                            {activePreset.answer}
                          </p>
                        </div>

                        {/* Interactive Citations */}
                        <div className="mt-4 grid gap-2 border-t border-slate-800 pt-3 sm:grid-cols-3">
                          {activePreset.citations.map((cit) => {
                            const highlighted = activeCitationId === cit.id;
                            return (
                              <button
                                key={cit.id}
                                type="button"
                                onClick={() => setActiveCitationId(cit.id)}
                                className={`flex flex-col rounded-md border p-2 text-left transition ${
                                  highlighted
                                    ? "border-[#3b82f6]/80 bg-[#1d4ed8]/15"
                                    : "border-slate-800 bg-[#0b1120]/80 hover:border-slate-600"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-mono text-[10px] font-semibold text-[#60a5fa]">
                                    [{cit.id}] Cited
                                  </span>
                                  <span className="font-mono text-[10px] text-emerald-400">
                                    {cit.relevance}
                                  </span>
                                </div>
                                <span className="mt-1 truncate text-[10.5px] font-semibold text-white">
                                  {cit.source}
                                </span>
                                <span className="font-mono text-[9.5px] text-slate-400">
                                  {cit.section}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {screenTab === "scope" ? (
                    <div className="flex flex-1 flex-col justify-between gap-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
                          Z3 Reference Pipeline
                        </p>
                        <h3 className="mt-1 text-[16px] font-bold text-white">
                          End-to-End RAG Execution Scope
                        </h3>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {[
                          {
                            step: "01",
                            name: "Ingest & Sync",
                            detail: "OCR, layout parsing, delta webhooks, ACL sync",
                            stat: "50+ sources",
                          },
                          {
                            step: "02",
                            name: "Hybrid Index",
                            detail: "Dense vectors + BM25 lexical shards + metadata",
                            stat: "18.4M chunks",
                          },
                          {
                            step: "03",
                            name: "Rerank & Filter",
                            detail: "Cross-encoder scoring with RBAC permission gates",
                            stat: "96.7% recall@3",
                          },
                          {
                            step: "04",
                            name: "Verify & Audit",
                            detail: "Citation span linking, PII mask, immutable trace",
                            stat: "0% uncited",
                          },
                        ].map((node) => (
                          <div
                            key={node.step}
                            className="rounded-lg border border-slate-800 bg-[#0b1120] p-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[11px] font-semibold text-[#60a5fa]">
                                {node.step} / {node.name}
                              </span>
                              <span className="font-mono text-[10px] text-emerald-400">
                                {node.stat}
                              </span>
                            </div>
                            <p className="mt-1.5 text-[11.5px] leading-relaxed text-slate-300">
                              {node.detail}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-800 pt-3 font-mono text-[10.5px] text-slate-400">
                        <span>Target cloud: AWS / GCP / Azure / On-Prem</span>
                        <button
                          type="button"
                          onClick={() => onNavigate("scope")}
                          className="font-semibold text-[#60a5fa] hover:text-blue-300"
                        >
                          Full scope matrix →
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {screenTab === "metrics" ? (
                    <div className="flex flex-1 flex-col justify-between gap-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-blue-300">
                            Live Eval Telemetry
                          </p>
                          <h3 className="mt-1 text-[16px] font-bold text-white">
                            Cluster Quality Snapshot
                          </h3>
                        </div>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-300">
                          All systems nominal
                        </span>
                      </div>

                      <div className="space-y-3.5">
                        {[
                          { label: "Grounded Faithfulness", value: "99.4%", width: "99%" },
                          { label: "Top-3 Retrieval Recall", value: "96.7%", width: "96%" },
                          { label: "Permission Sync Accuracy", value: "100%", width: "100%" },
                          { label: "Citation Latency Budget (<200ms)", value: "140ms", width: "78%" },
                        ].map((bar) => (
                          <div key={bar.label}>
                            <div className="mb-1 flex items-center justify-between text-[11.5px]">
                              <span className="text-slate-300">{bar.label}</span>
                              <span className="font-mono font-semibold text-white">
                                {bar.value}
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#2563eb] to-[#38bdf8]"
                                style={{ width: bar.width }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-slate-800 pt-3">
                        <div className="rounded-md bg-[#0b1120] p-2">
                          <div className="font-mono text-[10px] text-slate-400">Uptime</div>
                          <div className="font-mono text-[13px] font-semibold text-white">
                            99.98%
                          </div>
                        </div>
                        <div className="rounded-md bg-[#0b1120] p-2">
                          <div className="font-mono text-[10px] text-slate-400">Queries/day</div>
                          <div className="font-mono text-[13px] font-semibold text-white">
                            184K
                          </div>
                        </div>
                        <div className="rounded-md bg-[#0b1120] p-2">
                          <div className="font-mono text-[10px] text-slate-400">Eval Runs</div>
                          <div className="font-mono text-[13px] font-semibold text-emerald-400">
                            482 Pass
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Laptop Aluminum Base & Trackpad Lip */}
            <div className="z3-laptop-base relative -mx-2 h-4 rounded-b-[14px] rounded-t-[2px] sm:-mx-5 sm:h-5">
              <div
                aria-hidden="true"
                className="mx-auto h-1.5 w-24 rounded-b-md bg-slate-500/40 sm:w-32"
              />
            </div>
            <div
              aria-hidden="true"
              className="mx-auto mt-1 h-4 w-[88%] rounded-full bg-[#0b1120]/15 blur-md"
            />
          </div>

          {/* Floating Citation Proof Badge (Bottom Left) — clears laptop screen and bezel */}
          <div className="z3-float-b absolute -bottom-2 -left-2 z-20 hidden items-center gap-2.5 rounded-xl border border-[#e2e8f0] bg-white/95 px-3.5 py-2 shadow-[0_14px_30px_-14px_rgba(11,17,32,0.22)] backdrop-blur sm:flex">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            <div className="leading-tight">
              <div className="text-[12px] font-bold text-[#0b1120]">
                {activePreset.citations.length} Sources Verified
              </div>
              <div className="font-mono text-[10px] text-[#64748b]">
                p50 latency · {activePreset.latencyMs}ms
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
