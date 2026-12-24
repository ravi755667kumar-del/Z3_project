"use client";

import React, { useCallback, useEffect, useState } from "react";
import { NAV_ITEMS } from "./data/siteData";
import { AboutSection } from "./components/AboutSection";
import { CareersSection } from "./components/CareersSection";
import { ContactSection } from "./components/ContactSection";
import { Footer } from "./components/Footer";
import { HeroLaptop } from "./components/HeroLaptop";
import { CheckIcon, CloseIcon } from "./components/Icons";
import { Navbar } from "./components/Navbar";
import { PortfolioSection } from "./components/PortfolioSection";
import { PurposeScopeSection } from "./components/PurposeScopeSection";
import { ServicesSection } from "./components/ServicesSection";
import type { SectionId, ToastNotice } from "./types";

export function Z3Frontend() {
  const [activeSection, setActiveSection] = useState<SectionId>("home");
  const [selectedTopic, setSelectedTopic] = useState("Custom RAG Pilot (6 weeks)");
  const [topicKey, setTopicKey] = useState(0);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const navigateTo = useCallback((id: SectionId) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleSelectTopic = useCallback(
    (topic: string) => {
      setSelectedTopic(topic);
      setTopicKey((prev) => prev + 1);
      navigateTo("contact");
    },
    [navigateTo]
  );

  const notify = useCallback((title: string, message: string) => {
    setToast({
      id: Date.now(),
      title,
      message,
      tone: "success",
    });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // ScrollSpy to move the navbar underline instantaneously on scroll/jump
  useEffect(() => {
    const ids = NAV_ITEMS.map((item) => item.id);
    let ticking = false;

    const updateActive = () => {
      const scrollY = window.scrollY;
      const docBottom =
        window.innerHeight + scrollY >= document.documentElement.scrollHeight - 24;

      if (docBottom) {
        setActiveSection("contact");
        ticking = false;
        return;
      }

      const probe = scrollY + 150;
      let current: SectionId = "home";

      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= probe) {
          current = id;
        }
      }

      setActiveSection(current);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#fafbfc] text-[#0b1120]">
      <Navbar activeSection={activeSection} onNavigate={navigateTo} />

      <main>
        <HeroLaptop onNavigate={navigateTo} />
        <PurposeScopeSection onSelectTopic={handleSelectTopic} />
        <AboutSection />
        <ServicesSection onSelectTopic={handleSelectTopic} />
        <PortfolioSection onSelectTopic={handleSelectTopic} />
        <CareersSection onNotify={notify} />
        <ContactSection
          key={topicKey}
          topic={selectedTopic}
          onTopicChange={setSelectedTopic}
          onNotify={notify}
        />
      </main>

      <Footer onNavigate={navigateTo} onNotify={notify} />

      {/* Confirmation Toast */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 flex max-w-[380px] items-start gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-[0_20px_44px_-16px_rgba(11,17,32,0.3)]"
        >
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
            <CheckIcon className="h-4 w-4" />
          </span>
          <div className="flex-1">
            <div className="text-[13.5px] font-bold text-[#0b1120]">
              {toast.title}
            </div>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#475569]">
              {toast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-[#0b1120]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
