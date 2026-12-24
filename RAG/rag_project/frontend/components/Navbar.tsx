"use client";

import React, { useEffect, useState } from "react";
import { NAV_ITEMS } from "../data/siteData";
import type { SectionId } from "../types";
import { CloseIcon, MenuIcon } from "./Icons";
import { Z3Logo } from "./Z3Logo";

interface NavbarProps {
  activeSection: SectionId;
  onNavigate: (id: SectionId) => void;
}

export function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: SectionId
  ) => {
    event.preventDefault();
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? "border-b border-[#e2e8f0] bg-[#fafbfc]/95 shadow-[0_6px_24px_-16px_rgba(11,17,32,0.22)] backdrop-blur-md"
          : "border-b border-[#e2e8f0]/70 bg-[#fafbfc]/85 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex h-[74px] max-w-[1360px] items-center justify-between gap-4 px-5 sm:px-8">
        {/* Z3 Brand Logo */}
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, "home")}
          aria-label="Z3 Home"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8]"
        >
          <Z3Logo variant="dark" showTagline />
        </a>

        {/* Desktop Underline Navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-4 lg:flex xl:gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                data-active={isActive}
                aria-current={isActive ? "page" : undefined}
                onClick={(e) => handleLinkClick(e, item.id)}
                className="z3-nav-link text-[13px] font-semibold tracking-[-0.01em] xl:text-[13.5px]"
              >
                <span className="xl:hidden">{item.compactLabel}</span>
                <span className="hidden xl:inline">{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="z3-mobile-nav"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#0b1120] transition hover:border-[#cbd5e1] hover:bg-[#f2f5f9] lg:hidden"
        >
          {mobileOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {/* Mobile Drawer Navigation with Underline Setup */}
      {mobileOpen ? (
        <div
          id="z3-mobile-nav"
          className="border-t border-[#e2e8f0] bg-white px-5 pb-6 pt-3 shadow-lg lg:hidden"
        >
          <nav aria-label="Mobile Primary" className="flex flex-col">
            {NAV_ITEMS.map((item, idx) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  data-active={isActive}
                  onClick={(e) => handleLinkClick(e, item.id)}
                  className="flex items-center justify-between border-b border-[#f1f5f9] py-3.5 text-[15px] font-semibold text-[#0b1120] last:border-b-0"
                >
                  <span
                    className={`z3-nav-link py-1 ${
                      isActive ? "text-[#1d4ed8]" : "text-[#334155]"
                    }`}
                    data-active={isActive}
                  >
                    {item.label}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    0{idx + 1}
                  </span>
                </a>
              );
            })}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
