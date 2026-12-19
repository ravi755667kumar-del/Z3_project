"use client";

import { useState } from "react";

const features = [
  {
    tab: "Automation",
    title: "Why Partner with Our Powerful AI Agents?",
    description:
      "Partner with our AI agents for fast, reliable support, automated workflows and an enhanced customer experience, 24/7.",
    benefits: [
      "Always-on intelligence for real-time decision-making",
      "Continuous self-learning to improve over time",
      "Enterprise-grade integrations across your tech stack",
      "Performance optimized for speed and scale",
    ],
  },
  {
    tab: "Satisfaction",
    title: "Make Every Customer Feel Understood.",
    description:
      "Give every customer a thoughtful, on-brand experience with AI agents that are ready to help whenever they need it.",
    benefits: [
      "Helpful, human-feeling responses around the clock",
      "Personalized support informed by your business",
      "Consistent answers across every channel",
      "More time for your team to focus on people",
    ],
  },
  {
    tab: "Awareness",
    title: "See the Signals That Matter Most.",
    description:
      "Turn the conversations and activity across your business into a clearer picture of what is happening right now.",
    benefits: [
      "Real-time visibility into customer needs",
      "Spot trends and issues as they emerge",
      "Bring important context into one place",
      "Make informed decisions with confidence",
    ],
  },
  {
    tab: "Data-Driven Insights",
    title: "Turn Your Data Into Your Next Move.",
    description:
      "Ask a question in plain language and get clear insights, useful visualizations and practical next steps.",
    benefits: [
      "Explore data with Matplotlib and Seaborn",
      "Create clear charts, including pie plots",
      "Connect insights to your everyday tools",
      "Move from raw numbers to action faster",
    ],
  },
  {
    tab: "Optimization",
    title: "Let Your Best Work Happen Faster.",
    description:
      "Find and improve the small, repeatable workflows that add up to a more productive and efficient business.",
    benefits: [
      "Reduce repetitive work across your day",
      "Streamline handoffs between your tools",
      "Keep processes moving with fewer delays",
      "Scale up without adding more busywork",
    ],
  },
];

const integrations = [
  { name: "Shopify", mark: "S", className: "shopify", x: 11, y: 27 },
  { name: "GitHub", mark: "●", className: "github", x: 31, y: 15 },
  { name: "Make", mark: "⌘", className: "make", x: 43, y: 51 },
  { name: "Automation", mark: "⚙", className: "gear", x: 74, y: 27 },
  { name: "WordPress", mark: "W", className: "wordpress", x: 61, y: 49 },
  { name: "Google", mark: "G", className: "google", x: 58, y: 69 },
  { name: "Airtable", mark: "◆", className: "airtable", x: 83, y: 83 },
  { name: "Slack", mark: "••", className: "slack", x: 20, y: 67 },
  { name: "Zendesk", mark: "Z", className: "zendesk", x: 49, y: 91 },
  { name: "AI", mark: "✳", className: "ai", x: 93, y: 52 },
];

const connections = [
  [0, 1], [1, 2], [2, 3], [2, 4], [3, 9], [4, 5], [5, 6], [7, 8], [8, 5], [1, 4], [3, 4],
];

const workspaceApps = [
  { name: "Gmail", detail: "Email, handled", kind: "gmail" },
  { name: "Google Meet", detail: "Meetings, in sync", kind: "meet" },
  { name: "Google Drive", detail: "Files, organized", kind: "drive" },
  { name: "Google Sheets", detail: "Data, on autopilot", kind: "sheets" },
  { name: "Google Calendar", detail: "Time, taken care of", kind: "calendar" },
];

function WorkspaceMark({ kind }: { kind: string }) {
  if (kind === "gmail") return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285f4" d="M6 15v24h7V20z"/><path fill="#34a853" d="M35 20v19h7V15z"/><path fill="#ea4335" d="m6 15 6-5 12 10 12-10 6 5-18 15z"/><path fill="#c5221f" d="M35 20v19h7V15z"/><path fill="#fbbc04" d="M6 15v24h7V20z"/></svg>;
  if (kind === "meet") return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#00832d" d="M8 13a4 4 0 0 1 4-4h17a4 4 0 0 1 4 4v6l9-6v22l-9-6v6a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z"/><path fill="#2684fc" d="M8 13a4 4 0 0 1 4-4h9v15H8z"/><path fill="#00ac47" d="M21 9h8a4 4 0 0 1 4 4v6l-12 5z"/><path fill="#ffba00" d="m33 19 9-6v22l-9-6z"/></svg>;
  if (kind === "drive") return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#00832d" d="m15 7 8 0-13 23-4-7z"/><path fill="#0066da" d="m10 30 4 7h23l4-7z"/><path fill="#ffba00" d="M23 7h8l14 23h-8z"/><path fill="#ea4335" d="m31 7 14 23-4 7-14-23z"/></svg>;
  if (kind === "sheets") return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#188038" d="M11 6h18l10 10v25a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3"/><path fill="#34a853" d="M29 6v10h10z"/><path fill="none" stroke="#fff" strokeWidth="2.3" d="M15 22h18M15 28h18M15 34h18M21 20v17M27 20v17"/></svg>;
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285f4" d="M11 8h26a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3"/><path fill="#ea4335" d="M11 8h26a3 3 0 0 1 3 3v5H8v-5a3 3 0 0 1 3-3"/><path fill="#fff" d="M8 16h32v5H8zM16 26h5v5h-5zm11 0h5v5h-5z"/></svg>;
}

function WorkspacePreview() {
  return (
    <div className="workspace-visual" aria-label="Preview of an AI agent keeping work in sync">
      <div className="visual-halo" />
      <div className="workspace-window">
        <div className="window-top"><div className="window-brand"><span className="flow-mark">✳</span> flowstate</div><span className="window-avatar">A</span></div>
        <div className="window-intro"><div><small>MONDAY, OCTOBER 21</small><h3>Your day, in flow.</h3></div><span className="agent-live"><i /> Agent is on</span></div>
        <div className="welcome-card"><span className="welcome-spark">✳</span><div><small>YOUR AI AGENT</small><strong>Good morning, Alex</strong><p>I’ve cleared the busywork. Here’s what matters.</p></div><span className="welcome-more">···</span></div>
        <div className="preview-label">TAKEN CARE OF <span>3 updates</span></div>
        <div className="preview-activity"><div className="preview-app gmail"><WorkspaceMark kind="gmail"/><span><strong>Inbox, caught up</strong><small>Replied to 4 emails · Drafted 2 for review</small></span><time>9:41</time></div><div className="preview-app calendar"><WorkspaceMark kind="calendar"/><span><strong>Your afternoon, reshuffled</strong><small>Found a better time for your 1:1</small></span><time>9:36</time></div><div className="preview-app sheets"><WorkspaceMark kind="sheets"/><span><strong>Weekly report is ready</strong><small>Updated with the latest numbers</small></span><time>9:28</time></div></div>
        <div className="preview-input">Ask your agent anything... <button type="button" aria-label="Send message">↑</button></div>
      </div>
      <div className="preview-float meet-float"><span><WorkspaceMark kind="meet"/></span><div><strong>Meeting notes ready</strong><small>Google Meet · just now</small></div><i>✓</i></div>
      <div className="preview-float drive-float"><span><WorkspaceMark kind="drive"/></span><div><strong>Files, found</strong><small>Google Drive · 2 min ago</small></div><i>✓</i></div>
    </div>
  );
}

function AnalyticsPreview() {
  return (
    <div className="analytics-preview">
      <article className="analytics-line-card">
        <div className="analytics-card-head"><div><small>MATPLOTLIB · WEEKLY PERFORMANCE</small><h3>Revenue is trending up</h3></div><span>···</span></div>
        <div className="revenue-summary"><strong>$48,290</strong><span>↗ 18.6%</span><small>compared to last month</small></div>
        <div className="revenue-plot" role="img" aria-label="Revenue line chart showing an upward trend"><span>$50k</span><span>$40k</span><span>$30k</span><span>$20k</span><svg viewBox="0 0 460 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#267D61" stopOpacity=".28"/><stop offset="100%" stopColor="#267D61" stopOpacity="0"/></linearGradient></defs><path d="M0 119 C25 109 37 112 65 98 S107 101 132 84 S170 81 198 90 S238 67 263 70 S300 57 328 62 S371 32 395 41 S435 18 460 9 V150 H0Z" fill="url(#revenueFill)"/><path d="M0 119 C25 109 37 112 65 98 S107 101 132 84 S170 81 198 90 S238 67 263 70 S300 57 328 62 S371 32 395 41 S435 18 460 9" fill="none" stroke="#267D61" strokeWidth="3" vectorEffect="non-scaling-stroke"/></svg></div>
        <div className="plot-days"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
        <div className="agent-insight"><span>✳</span><p><strong>Agent insight</strong><br/>Friday’s campaign drove your biggest lift this week.</p></div>
      </article>
      <div className="analytics-mini-row">
        <article className="analytics-mini"><small>MATPLOTLIB · PIE PLOT</small><strong>Revenue mix</strong><div className="home-pie" role="img" aria-label="Revenue mix pie chart"/><div className="pie-key"><span>● Product</span><span>● Services</span><span>● Other</span></div></article>
        <article className="analytics-mini"><small>SEABORN · HEATMAP</small><strong>Weekly activity</strong><div className="home-heatmap" role="img" aria-label="Weekly activity heatmap">{Array.from({ length: 28 }, (_, index) => <i key={index} className={`heat-${(index * 3 + Math.floor(index / 4)) % 5}`} />)}</div><div className="heat-days"><span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span></div></article>
      </div>
    </div>
  );
}

function NetworkIllustration() {
  return (
    <div className="network-panel" aria-label="AI agents connected to business apps">
      <svg className="network-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {connections.map(([from, to]) => (
          <line
            key={`${from}-${to}`}
            x1={integrations[from].x}
            y1={integrations[from].y}
            x2={integrations[to].x}
            y2={integrations[to].y}
          />
        ))}
      </svg>
      {integrations.map((app) => (
        <div
          className={`network-node ${app.className}`}
          key={app.name}
          style={{ left: `${app.x}%`, top: `${app.y}%` }}
          title={app.name}
          aria-label={app.name}
        >
          <span>{app.mark}</span>
        </div>
      ))}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true">
      <circle cx="9" cy="9" r="7" />
      <path d="m5.7 9 2.1 2.1 4.6-4.6" />
    </svg>
  );
}

export default function Home() {
  const [activeFeature, setActiveFeature] = useState(0);
  const feature = features[activeFeature];

  return (
    <main className="site-main">
      <div className="legacy-home">
        <header className="legacy-header">
          <a className="legacy-wordmark" href="#home"><span>✳</span>flowstate<span className="wordmark-dot">.</span></a>
          <nav aria-label="Main navigation"><a href="#analytics">AI insights</a><a href="#integrations">Integrations</a><a href="#inner-page">Why flowstate</a></nav>
          <a className="legacy-header-cta" href="mailto:hello@flowstate.ai">Get early access <span>↗</span></a>
        </header>
        <section className="legacy-hero" id="home">
          <div className="legacy-hero-copy">
            <span className="legacy-kicker"><i /> AI AGENTS, MEET YOUR WORKDAY</span>
            <h2>More flow.<br/><span>Less busywork.</span></h2>
            <p>Meet the AI agents that bring your Google Workspace together. Your inbox, meetings, files, and plans — handled seamlessly, so you can focus on what matters.</p>
            <div className="legacy-actions"><a href="mailto:hello@flowstate.ai" className="legacy-primary">Get early access <span>↗</span></a><a href="#inner-page" className="legacy-secondary"><i>▶</i> See how it works</a></div>
            <div className="legacy-proof"><div className="proof-avatars"><i>A</i><i>M</i><i>J</i></div><div><strong>★★★★★</strong><small>For people with a lot on their plate</small></div></div>
          </div>
          <WorkspacePreview />
        </section>
        <section className="legacy-integrations" id="integrations">
          <div className="integrations-intro"><small>ONE WORKSPACE, IN SYNC</small><p>Your tools already work together.<br/><strong>Now your AI does, too.</strong></p></div>
          <div className="workspace-app-list">{workspaceApps.map((app) => <div className="workspace-app" key={app.kind}><span className={`workspace-app-icon ${app.kind}`}><WorkspaceMark kind={app.kind}/></span><span><strong>{app.name}</strong><small>{app.detail}</small></span></div>)}</div>
        </section>
        <section className="legacy-analytics" id="analytics">
          <div className="legacy-analytics-copy"><small> A LITTLE MORE INTELLIGENCE</small><h2>Your data has<br/><span>a story to tell.</span></h2><p>Ask your AI agent a question. Get a clear answer, a beautiful chart, and the context behind it — without wrestling with notebooks or spreadsheets.</p><div className="analytics-tool-pills"><span>Matplotlib</span><span>Seaborn</span><span>Pandas</span><i>and more</i></div><a href="#inner-page">Explore AI insights <b>↗</b></a></div>
          <AnalyticsPreview />
        </section>
        <footer className="legacy-footer"><span>✳</span> One thoughtful AI agent. All your everyday tools. <strong>Seamless by design.</strong><a href="#inner-page">Explore the details ↗</a></footer>
      </div>

      <section className="domain-page" id="inner-page">
      <div className="domain-section">
        <div className="domain-heading">
          <span className="eyebrow">AI THAT WORKS WHERE YOU DO</span>
          <h1>Precision-Built AI for<br />Every Domain</h1>
          <p>Purposeful intelligence for every part of your business.</p>
        </div>

        <div className="feature-tabs" role="tablist" aria-label="AI agent benefits">
          {features.map((item, index) => (
            <button
              className={`feature-tab${activeFeature === index ? " active" : ""}`}
              key={item.tab}
              onClick={() => setActiveFeature(index)}
              role="tab"
              aria-selected={activeFeature === index}
              type="button"
            >
              {item.tab}
            </button>
          ))}
        </div>

        <div className="feature-layout" role="tabpanel">
          <div className="feature-copy">
            <span className="feature-kicker">BUILT AROUND YOUR BUSINESS</span>
            <h2>{feature.title}</h2>
            <p className="feature-description">{feature.description}</p>
            <ul className="benefit-list">
              {feature.benefits.map((benefit) => (
                <li key={benefit}><CheckIcon /><span>{benefit}</span></li>
              ))}
            </ul>
            <a className="feature-cta" href="mailto:hello@flowstate.ai">Automate Today <span>↗</span></a>
          </div>
          <NetworkIllustration />
        </div>

        <div className="domain-footer"><span className="footer-mark">✳</span> One intelligent layer. Your whole workflow. <strong>Seamlessly connected.</strong></div>
      </div>
      </section>
    </main>
  );
}
