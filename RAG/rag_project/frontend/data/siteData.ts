import type {
  CareerRole,
  LeadershipMember,
  NavItem,
  OfferingItem,
  PortfolioProject,
  PurposePillar,
  RagDemoPreset,
  ScopeDomain,
  StatItem,
} from "../types";

export const NAV_ITEMS: NavItem[] = [
  { id: "home", label: "Home", compactLabel: "Home", href: "#home" },
  { id: "purpose", label: "Purpose", compactLabel: "Purpose", href: "#purpose" },
  { id: "scope", label: "Scope", compactLabel: "Scope", href: "#scope" },
  { id: "about", label: "About Us", compactLabel: "About Us", href: "#about" },
  {
    id: "services",
    label: "Our Services / Products",
    compactLabel: "Services / Products",
    href: "#services",
  },
  {
    id: "portfolio",
    label: "Projects / Portfolio",
    compactLabel: "Projects / Portfolio",
    href: "#portfolio",
  },
  { id: "careers", label: "Careers", compactLabel: "Careers", href: "#careers" },
  { id: "contact", label: "Contact Us", compactLabel: "Contact Us", href: "#contact" },
];

export const HERO_METRICS = [
  { value: "99.4%", label: "Citation accuracy" },
  { value: "140ms", label: "Median retrieval" },
  { value: "42+", label: "Enterprise deployments" },
];

export const RAG_DEMO_PRESETS: RagDemoPreset[] = [
  {
    id: "compliance",
    label: "Compliance Risks",
    query: "Summarize Q4 vendor compliance risks across European contracts.",
    latencyMs: 138,
    confidence: "99.2%",
    answer:
      "Three active vendor contracts require addendum renewals before Q1 close: regional data residency clauses [1], sub-processor audit schedules [2], and updated SLA breach notification windows of 24 hours [3]. Zero critical encryption exceptions were flagged.",
    citations: [
      { id: 1, source: "EU_DPA_Matrix_2026.pdf", section: "p. 14 · §3.2", relevance: "0.97" },
      { id: 2, source: "Vendor_Audit_Q4.docx", section: "p. 6 · Table 2", relevance: "0.94" },
      { id: 3, source: "Master_SLA_v4.pdf", section: "p. 22 · §8.1", relevance: "0.91" },
    ],
  },
  {
    id: "latency",
    label: "SLA Latency",
    query: "Compare hybrid retrieval latency across our production clusters.",
    latencyMs: 112,
    confidence: "98.8%",
    answer:
      "Across 18.4M indexed chunks, Z3 hybrid dense + BM25 retrieval averages 112ms in Frankfurt [1] and 126ms in Virginia [2] at p50. Adding cross-encoder reranking increases p95 latency by 34ms while lifting top-3 recall from 84.1% to 96.7% [3].",
    citations: [
      { id: 1, source: "Benchmark_EU_Central.json", section: "run #482", relevance: "0.98" },
      { id: 2, source: "Benchmark_US_East.json", section: "run #479", relevance: "0.96" },
      { id: 3, source: "Reranker_Eval_v3.md", section: "Summary §1", relevance: "0.95" },
    ],
  },
  {
    id: "onboarding",
    label: "FinTech Scope",
    query: "Outline the 6-week RAG rollout scope for a FinTech knowledge desk.",
    latencyMs: 154,
    confidence: "99.5%",
    answer:
      "Week 1–2 covers encrypted ingestion connectors, semantic chunking, and RBAC mirroring [1]. Week 3–4 launches hybrid search, citation guardrails, and analyst evaluation sets [2]. Week 5–6 completes SOC2 evidence logging, load testing, and shadow production sign-off [3].",
    citations: [
      { id: 1, source: "Z3_Delivery_Playbook.pdf", section: "Phase 1", relevance: "0.99" },
      { id: 2, source: "Eval_Harness_Spec.md", section: "§4 Metrics", relevance: "0.93" },
      { id: 3, source: "Security_Readiness_List.xlsx", section: "Tab: SOC2", relevance: "0.92" },
    ],
  },
];

export const PURPOSE_PILLARS: PurposePillar[] = [
  {
    index: "01",
    title: "Verifiable Answers Only",
    description:
      "Every generated response links directly back to the exact policy, contract, ticket, or technical specification that supports it — eliminating ungrounded guesswork.",
    metric: "0%",
    metricLabel: "Uncited production claims",
    icon: "target",
  },
  {
    index: "02",
    title: "Private by Architecture",
    description:
      "Customer records stay inside isolated VPC boundaries with document-level access controls inherited automatically from existing identity providers.",
    metric: "SOC2",
    metricLabel: "Type II aligned controls",
    icon: "shield",
  },
  {
    index: "03",
    title: "Startup Velocity, Enterprise Rigor",
    description:
      "We compress multi-quarter AI experiments into focused six-week engineering engagements that ship measurable workflows directly to your teams.",
    metric: "6 wks",
    metricLabel: "Average idea to pilot",
    icon: "bolt",
  },
  {
    index: "04",
    title: "Built to Evolve With Models",
    description:
      "Our modular retrieval fabric separates chunking, embeddings, ranking, and generation so teams upgrade foundation models without rebuilding pipelines.",
    metric: "100%",
    metricLabel: "Model-agnostic stack",
    icon: "layers",
  },
];

export const SCOPE_DOMAINS: ScopeDomain[] = [
  {
    id: "knowledge",
    label: "Enterprise Knowledge",
    summary:
      "End-to-end scope for turning fragmented internal docs, PDFs, wikis, tickets, and SQL tables into one fast, citation-backed workspace.",
    sla: "99.95% uptime SLA",
    deliverables: [
      "Unified semantic + keyword search across unstructured and structured sources",
      "Multi-language document parsing for PDFs, slides, spreadsheets, and HTML",
      "Role-aware answer synthesis respecting existing team and folder permissions",
      "Human-in-the-loop feedback queues with automatic citation regression tracking",
    ],
    integrations: ["Notion", "Confluence", "Google Drive", "SharePoint", "Slack", "Zendesk"],
    boundaryNote:
      "Includes source permission syncing and scheduled incremental indexing. Legacy ERP custom exports are scoped during Week 1 discovery.",
  },
  {
    id: "pipeline",
    label: "RAG & Data Pipelines",
    summary:
      "Precision ingestion, layout-aware chunking, hybrid retrieval tuning, and automated evaluation suites engineered for production reliability.",
    sla: "<180ms p50 query latency",
    deliverables: [
      "Layout-preserving OCR and table extraction for dense technical manuals",
      "Adaptive chunking strategies with metadata enrichment and parent-child mapping",
      "Dense vector + BM25 hybrid retrieval with cross-encoder reranking pipelines",
      "Continuous golden-set evaluation for faithfulness, recall, and drift alerts",
    ],
    integrations: ["PostgreSQL / pgvector", "Qdrant", "Pinecone", "S3", "Snowflake", "Kafka"],
    boundaryNote:
      "Supports streaming delta updates and full re-index workflows without downtime. GPU inference capacity is provisioned inside client cloud accounts.",
  },
  {
    id: "security",
    label: "Security & Governance",
    summary:
      "Complete guardrails so compliance, legal, and InfoSec teams can approve AI copilots with full auditability and zero silent data leaks.",
    sla: "Zero external training retention",
    deliverables: [
      "SSO / SCIM integration with row-level and document-level RBAC enforcement",
      "PII detection, redaction, and prompt-injection defense before model calls",
      "Immutable query-to-citation audit trails ready for compliance inspection",
      "Confidence thresholds with safe abstention when evidence is insufficient",
    ],
    integrations: ["Okta", "Azure AD", "AWS KMS", "HashiCorp Vault", "Datadog", "OpenTelemetry"],
    boundaryNote:
      "All encryption keys remain customer-managed when deployed in VPC or air-gapped environments. Penetration testing summaries included pre-launch.",
  },
  {
    id: "deployment",
    label: "Cloud & Deployment",
    summary:
      "From rapid developer sandboxes to multi-region production rollouts, Z3 owns containerization, observability, and handover enablement.",
    sla: "24/7 incident escalation option",
    deliverables: [
      "Terraform and Kubernetes modules for AWS, GCP, Azure, or on-prem GPU clusters",
      "CI/CD promotion pipelines with offline evaluation gates before every release",
      "Cost, token usage, latency, and retrieval-quality telemetry dashboards",
      "Engineering enablement sessions, runbooks, and architecture documentation",
    ],
    integrations: ["AWS EKS", "GCP GKE", "Azure AKS", "Docker", "Terraform", "GitHub Actions"],
    boundaryNote:
      "Full source ownership transfers to client engineering upon handover, with optional quarterly optimization retainers.",
  },
];

export const ABOUT_STATS: StatItem[] = [
  { value: "2023", label: "Founded", detail: "Built by search & ML systems engineers" },
  { value: "18M+", label: "Indexed Chunks", detail: "Live across active enterprise pilots" },
  { value: "38", label: "Specialists", detail: "Engineers, researchers, and product designers" },
  { value: "99.9%", label: "Reliability", detail: "Observed uptime across client clusters" },
];

export const LEADERSHIP_TEAM: LeadershipMember[] = [
  {
    initials: "RK",
    name: "Rohan Kulkarni",
    role: "Co-Founder & CEO",
    bio: "Former distributed search lead focused on reliable enterprise AI systems and startup execution.",
    accent: "from-[#0b1120] to-[#1e3a8a]",
  },
  {
    initials: "AM",
    name: "Ananya Mehta",
    role: "Co-Founder & CTO",
    bio: "Retrieval systems architect specializing in hybrid ranking, evaluation harnesses, and low-latency inference.",
    accent: "from-[#1d4ed8] to-[#0ea5e9]",
  },
  {
    initials: "DS",
    name: "Daniel Sato",
    role: "VP of Product & Design",
    bio: "Crafts high-trust human-AI interfaces for legal, financial, and clinical knowledge teams.",
    accent: "from-[#0f172a] to-[#334155]",
  },
  {
    initials: "NP",
    name: "Nadia Patel",
    role: "Head of Applied Security",
    bio: "Leads zero-trust VPC deployments, RBAC enforcement, and SOC2 readiness across regulated sectors.",
    accent: "from-[#065f46] to-[#059669]",
  },
];

export const OFFERINGS: OfferingItem[] = [
  // Services
  {
    id: "srv-rag-arch",
    kind: "service",
    tag: "Core Advisory",
    title: "Custom RAG Architecture",
    subtitle: "From blueprint to production pipeline",
    description:
      "We design and ship domain-specific retrieval architectures tailored to your document structures, accuracy targets, and latency budgets.",
    features: [
      "Document taxonomy & chunking audit",
      "Hybrid dense + lexical retrieval setup",
      "Golden evaluation dataset curation",
      "Production rollout & team handover",
    ],
    metric: "4–6 week delivery",
    icon: "cpu",
  },
  {
    id: "srv-data-eng",
    kind: "service",
    tag: "Infrastructure",
    title: "Data & Vector Engineering",
    subtitle: "High-throughput ingestion at scale",
    description:
      "Automated ETL pipelines that extract tables, charts, and scanned records with continuous delta syncing and strict schema hygiene.",
    features: [
      "Multi-format OCR & layout parsing",
      "Incremental webhook & CDC syncing",
      "Vector index tuning & cost optimization",
      "Metadata enrichment pipelines",
    ],
    metric: "Up to 10M docs/day",
    icon: "database",
  },
  {
    id: "srv-eval-sec",
    kind: "service",
    tag: "Assurance",
    title: "AI Evaluation & Guardrails",
    subtitle: "Eliminate hallucinations before launch",
    description:
      "Systematic red-teaming, citation verification scoring, and automated CI regression gates so every model update improves trust.",
    features: [
      "Faithfulness & groundedness benchmarks",
      "PII scrubbing & injection protection",
      "Role-based permission testing",
      "Audit logging & compliance packs",
    ],
    metric: "99%+ verified recall",
    icon: "shield",
  },
  {
    id: "srv-strategy",
    kind: "service",
    tag: "Enablement",
    title: "AI Product & UX Strategy",
    subtitle: "Workflows people actually adopt",
    description:
      "Partnering with product leaders to turn raw LLM capabilities into calm, transparent interfaces with inline citations and fast review loops.",
    features: [
      "Executive opportunity & ROI scoping",
      "Rapid clickable prototypes in 10 days",
      "Human-in-the-loop review UX design",
      "Adoption analytics & iteration cadence",
    ],
    metric: "3.2× faster adoption",
    icon: "compass",
  },
  // Products
  {
    id: "prd-retrieve",
    kind: "product",
    tag: "Flagship Platform",
    title: "Z3 Retrieve",
    subtitle: "Hybrid enterprise search engine",
    description:
      "Our drop-in retrieval API combining semantic embeddings, BM25 keyword precision, and adaptive reranking with sub-150ms response times.",
    features: [
      "Zero-copy metadata filtering",
      "Built-in citation span offsets",
      "Plug-and-play model routing",
      "Real-time index health console",
    ],
    metric: "140ms median p50",
    icon: "sparkles",
  },
  {
    id: "prd-sync",
    kind: "product",
    tag: "Connectors",
    title: "Z3 Sync",
    subtitle: "50+ enterprise data connectors",
    description:
      "Managed ingestion layer that continuously mirrors documents and access permissions from cloud drives, wikis, ticketing systems, and SQL warehouses.",
    features: [
      "Automatic ACL & permission mirroring",
      "Smart diff-based re-embedding",
      "Visual parse preview & QA rules",
      "Retry queues & alerting built in",
    ],
    metric: "50+ native sources",
    icon: "plug",
  },
  {
    id: "prd-studio",
    kind: "product",
    tag: "Workspace",
    title: "Z3 Studio",
    subtitle: "Evaluation & prompt workbench",
    description:
      "Collaborative desktop-class studio where engineers and domain experts inspect retrieved chunks, compare models side-by-side, and approve releases.",
    features: [
      "Side-by-side model & chunker diffs",
      "One-click citation inspection",
      "Shareable test suites & scorecards",
      "Slack & GitHub release gates",
    ],
    metric: "4× faster iteration",
    icon: "terminal",
  },
  {
    id: "prd-guard",
    kind: "product",
    tag: "Compliance",
    title: "Z3 Guard",
    subtitle: "Policy firewall & audit ledger",
    description:
      "Lightweight proxy layer enforcing PII redaction, approved-source constraints, spending limits, and tamper-evident compliance logs.",
    features: [
      "Inline PII & secret masking",
      "Custom refusal & abstention rules",
      "Per-team token & budget controls",
      "SOC2 & ISO audit export API",
    ],
    metric: "100% trace coverage",
    icon: "globe",
  },
];

export const PORTFOLIO_PROJECTS: PortfolioProject[] = [
  {
    id: "ledger-iq",
    title: "LedgerIQ Financial RAG Desk",
    client: "Northstar Capital Partners",
    category: "RAG Systems",
    year: "2026",
    summary:
      "Citation-verified research assistant unifying 1.8M quarterly filings, earnings transcripts, and credit memos for investment analysts.",
    challenge:
      "Analysts spent 14+ hours each week cross-checking covenant exceptions across nested PDFs and scanned financial tables with zero unified search.",
    solution:
      "Deployed Z3 Retrieve with layout-aware table extraction, hybrid semantic-BM25 ranking, and inline page-number citation drawers inside an isolated VPC.",
    outcomes: [
      { label: "Research time saved", value: "68%" },
      { label: "Citation accuracy", value: "99.4%" },
      { label: "Query latency (p50)", value: "132ms" },
    ],
    stack: ["Next.js", "Python", "pgvector", "Cross-Encoder", "AWS EKS"],
    image: "/images/project-rag-finance.jpg",
    imageAlt: "Layered translucent glass document sheets with subtle cobalt blue illumination",
  },
  {
    id: "med-atlas",
    title: "MedAtlas Clinical Evidence Copilot",
    client: "Veridian Health Systems",
    category: "AI Products",
    year: "2026",
    summary:
      "Fast bedside protocol lookup combining hospital guidelines, pharmacology sheets, and peer-reviewed summaries with safe abstention rules.",
    challenge:
      "Clinicians needed instant protocol verification without risking hallucinated dosage values or outdated policy references.",
    solution:
      "Built Z3 Studio + Z3 Guard workflows with strict version pinning, medical taxonomy indexing, and mandatory source snippet expansion for every answer.",
    outcomes: [
      { label: "Weekly active clinicians", value: "4,200+" },
      { label: "Outdated citation rate", value: "0.0%" },
      { label: "Lookup speed gain", value: "5.4×" },
    ],
    stack: ["React", "FastAPI", "Qdrant", "Z3 Guard", "Terraform"],
    image: "/images/project-health-ai.jpg",
    imageAlt: "Precision aluminum and clear borosilicate glass geometric rings in soft daylight",
  },
  {
    id: "fabric-cloud",
    title: "Helix Multi-Region Vector Fabric",
    client: "Kestrel Cloud Infrastructure",
    category: "Infrastructure",
    year: "2025",
    summary:
      "Active-active retrieval backbone indexing 24M engineering runbooks, telemetry docs, and incident retrospectives across EU and US regions.",
    challenge:
      "Global SRE teams experienced high search latency and regional compliance constraints preventing centralized document storage.",
    solution:
      "Architected a federated Z3 Sync ingestion mesh with regional encryption keys, Kafka streaming updates, and automated failover routing.",
    outcomes: [
      { label: "Indexed documents", value: "24M+" },
      { label: "Global availability", value: "99.98%" },
      { label: "Embedding cost cut", value: "41%" },
    ],
    stack: ["Go", "Kafka", "Kubernetes", "OpenTelemetry", "GCP GKE"],
    image: "/images/project-enterprise-cloud.jpg",
    imageAlt: "Anodized dark-slate modular aluminum blades with delicate cobalt optical fibers",
  },
  {
    id: "foundry-hub",
    title: "Atlas Internal Engineering Hub",
    client: "Z3 Studio Blueprint",
    category: "Enterprise",
    year: "2025",
    summary:
      "Collaborative startup knowledge portal uniting architecture RFCs, onboarding docs, design specs, and Slack decisions into one workspace.",
    challenge:
      "Rapid team growth left tribal knowledge scattered across hundreds of threads, delaying new engineer ramp-up and causing repeated debates.",
    solution:
      "Rolled out Z3 Sync connectors for GitHub, Slack, and Notion alongside a clean web portal featuring role-aware answers and stale-doc alerts.",
    outcomes: [
      { label: "Onboarding ramp time", value: "-46%" },
      { label: "Docs kept current", value: "94%" },
      { label: "Daily team searches", value: "8,900+" },
    ],
    stack: ["TypeScript", "Next.js", "Z3 Sync", "Okta SSO", "PostgreSQL"],
    image: "/images/z3-studio-workspace.jpg",
    imageAlt: "Engineers collaborating around a sleek silver laptop in a bright minimalist studio",
  },
];

export const CAREER_ROLES: CareerRole[] = [
  {
    id: "sr-rag-eng",
    title: "Senior RAG & Retrieval Engineer",
    department: "AI & ML",
    location: "Bengaluru / Remote (Hybrid)",
    type: "Full-time",
    experience: "4+ years",
    compensation: "$85K – $125K + Equity",
    summary:
      "Architect hybrid retrieval pipelines, rerankers, and continuous evaluation suites powering Z3 enterprise deployments.",
    responsibilities: [
      "Design chunking, indexing, and reranking architectures tailored to messy real-world corpora.",
      "Build automated offline evaluation benchmarks tracking recall, faithfulness, and latency.",
      "Collaborate directly with client engineering teams during 6-week pilot sprints.",
    ],
    requirements: [
      "Strong Python or TypeScript systems background with production search experience.",
      "Hands-on work with pgvector, Qdrant, OpenSearch, or Elasticsearch at scale.",
      "Clear written communication and obsession with grounded, measurable quality.",
    ],
  },
  {
    id: "fullstack-ts",
    title: "Full-Stack Product Engineer",
    department: "Engineering",
    location: "Bengaluru / Remote",
    type: "Full-time",
    experience: "3+ years",
    compensation: "$70K – $105K + Equity",
    summary:
      "Build fast, intuitive Next.js workspaces, citation inspectors, and real-time evaluation tools for Z3 Studio.",
    responsibilities: [
      "Ship polished, accessible React & TypeScript interfaces with crisp streaming interactions.",
      "Design clean API contracts between frontend workbenches and Python retrieval services.",
      "Partner closely with design to maintain Z3's high-trust visual craft across every screen.",
    ],
    requirements: [
      "Deep fluency in React, Next.js, TypeScript, and modern CSS / Tailwind.",
      "Experience building data-dense B2B dashboards or developer tools.",
      "Comfort debugging end-to-end performance, caching, and API latency.",
    ],
  },
  {
    id: "infra-sec",
    title: "Platform & Security Engineer",
    department: "Engineering",
    location: "Remote (EU / India)",
    type: "Full-time",
    experience: "4+ years",
    compensation: "$80K – $120K + Equity",
    summary:
      "Own zero-trust VPC deployments, Kubernetes automation, KMS key isolation, and SOC2 observability pipelines.",
    responsibilities: [
      "Maintain reusable Terraform modules for AWS, GCP, and Azure customer environments.",
      "Harden SSO/SCIM flows, secret management, and immutable audit logging.",
      "Lead incident response readiness and automated performance scaling.",
    ],
    requirements: [
      "Production expertise with Kubernetes, Terraform, Docker, and cloud IAM.",
      "Familiarity with enterprise compliance frameworks such as SOC2 or ISO 27001.",
      "Strong scripting skills in Go, Python, or Bash.",
    ],
  },
  {
    id: "product-designer",
    title: "Senior Product Designer (AI Systems)",
    department: "Design",
    location: "Bengaluru / Hybrid",
    type: "Full-time",
    experience: "4+ years",
    compensation: "$68K – $98K + Equity",
    summary:
      "Define how enterprise teams inspect citations, steer AI agents, and collaborate safely inside Z3 Studio.",
    responsibilities: [
      "Own end-to-end UX from research sketches through shipped Figma systems and polish QA.",
      "Create crisp visual patterns for confidence states, document diffs, and source lineage.",
      "Evolve Z3's editorial brand language across web, product, and launch narratives.",
    ],
    requirements: [
      "Portfolio demonstrating refined B2B SaaS, dev-tool, or AI workflow products.",
      "Strong systems thinking across typography, spacing, and interactive micro-details.",
      "Ability to prototype directly in code or high-fidelity interactive tools.",
    ],
  },
  {
    id: "forward-pm",
    title: "Technical Product Manager — RAG",
    department: "Product",
    location: "London / Bengaluru / Remote",
    type: "Full-time",
    experience: "3+ years",
    compensation: "$78K – $112K + Equity",
    summary:
      "Bridge customer workflows, scope boundaries, and engineering delivery for high-impact enterprise AI launches.",
    responsibilities: [
      "Lead Week 1 scoping workshops to align Purpose, Scope, and measurable KPI targets.",
      "Prioritize roadmap investments across Z3 Retrieve, Z3 Sync, and Z3 Guard.",
      "Work alongside applied ML engineers to review eval metrics before client go-live.",
    ],
    requirements: [
      "Track record shipping technical APIs, data platforms, or enterprise AI software.",
      "Comfort reading evaluation scorecards and translating tradeoffs for executives.",
      "High ownership, calm clarity, and strong customer empathy.",
    ],
  },
];
