"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { workspaceNavGroups, workspaceNavItems } from "../nav-config";
import { NavIcon } from "./NavIcon";

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const mobileOpen = mobileOpenPath === pathname;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpenPath(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const currentItem =
    workspaceNavItems.find((item) => item.href === pathname) ??
    workspaceNavItems[0];

  return (
    <div className={`ws-shell${collapsed ? " is-collapsed" : ""}`}>
      {mobileOpen && (
        <button
          type="button"
          className="ws-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpenPath(null)}
        />
      )}

      <aside
        className={`ws-sidebar${mobileOpen ? " is-open" : ""}`}
        aria-label="Workspace navigation"
      >
        <div className="ws-sidebar-head">
          <Link href="/" className="ws-brand" title="Back to Flowstate home">
            <span className="ws-brand-mark">✳</span>
            <span className="ws-brand-name">
              flowstate<b>.</b>
            </span>
          </Link>

          <button
            type="button"
            className="ws-collapse-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              {collapsed ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="m6 3.5 4.5 4.5L6 12.5" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="m10 3.5-4.5 4.5L10 12.5" />
              )}
            </svg>
          </button>

          <button
            type="button"
            className="ws-mobile-close"
            onClick={() => setMobileOpenPath(null)}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <nav className="ws-nav">
          {workspaceNavGroups.map((group) => {
            const items = workspaceNavItems.filter((item) => item.group === group);
            return (
              <div className="ws-nav-group" key={group}>
                <span className="ws-nav-group-label">{group}</span>
                <div className="ws-nav-list">
                  {items.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        className={`ws-nav-link${isActive ? " active" : ""}`}
                        aria-current={isActive ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                      >
                        <span className="ws-nav-icon">
                          <NavIcon id={item.id} />
                        </span>
                        <span className="ws-nav-text">{item.label}</span>
                        {item.badge && (
                          <span className="ws-nav-badge">{item.badge}</span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="ws-sidebar-foot">
          <div className="ws-agent-pill">
            <span className="ws-live-dot" />
            <span className="ws-agent-pill-text">Agent is on</span>
          </div>

          <div className="ws-user-row">
            <span className="ws-user-avatar">A</span>
            <div className="ws-user-meta">
              <strong>Alex Morgan</strong>
              <small>alex@flowstate.ai</small>
            </div>
          </div>

          <Link href="/" className="ws-back-home">
            <span aria-hidden="true">←</span>
            <span className="ws-back-home-text">Back to landing</span>
          </Link>
        </div>
      </aside>

      <div className="ws-main-column">
        <header className="ws-topbar">
          <div className="ws-topbar-left">
            <button
              type="button"
              className="ws-menu-btn"
              onClick={() => setMobileOpenPath(pathname)}
              aria-label="Open sidebar navigation"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path strokeLinecap="round" d="M3 5.5h14M3 10h14M3 14.5h14" />
              </svg>
            </button>
            <div className="ws-topbar-title">
              <h1>{currentItem.label}</h1>
              <p>{currentItem.subtitle}</p>
            </div>
          </div>

          <div className="ws-topbar-actions">
            <Link href="/workspace/agent" className="ws-topbar-primary">
              <span>✳</span> Ask AI Agent
            </Link>
            <Link href="/" className="ws-topbar-secondary">
              Home
            </Link>
          </div>
        </header>

        <main className="ws-content">{children}</main>
      </div>
    </div>
  );
}
