export type SectionId =
  | "home"
  | "purpose"
  | "scope"
  | "about"
  | "services"
  | "portfolio"
  | "careers"
  | "contact";

export interface NavItem {
  id: SectionId;
  label: string;
  compactLabel: string;
  href: string;
}

export interface PurposePillar {
  index: string;
  title: string;
  description: string;
  metric: string;
  metricLabel: string;
  icon: "target" | "shield" | "bolt" | "layers";
}

export interface ScopeDomain {
  id: string;
  label: string;
  summary: string;
  sla: string;
  deliverables: string[];
  integrations: string[];
  boundaryNote: string;
}

export interface StatItem {
  value: string;
  label: string;
  detail: string;
}

export interface LeadershipMember {
  initials: string;
  name: string;
  role: string;
  bio: string;
  accent: string;
}

export interface OfferingItem {
  id: string;
  kind: "service" | "product";
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  features: string[];
  metric: string;
  icon: "cpu" | "database" | "shield" | "compass" | "sparkles" | "plug" | "terminal" | "globe";
}

export type ProjectCategory =
  | "All"
  | "RAG Systems"
  | "AI Products"
  | "Enterprise"
  | "Infrastructure";

export interface PortfolioProject {
  id: string;
  title: string;
  client: string;
  category: Exclude<ProjectCategory, "All">;
  year: string;
  summary: string;
  challenge: string;
  solution: string;
  outcomes: { label: string; value: string }[];
  stack: string[];
  image: string;
  imageAlt: string;
}

export type JobDepartment = "All" | "Engineering" | "AI & ML" | "Product" | "Design";

export interface CareerRole {
  id: string;
  title: string;
  department: Exclude<JobDepartment, "All">;
  location: string;
  type: string;
  experience: string;
  compensation: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
}

export interface DemoCitation {
  id: number;
  source: string;
  section: string;
  relevance: string;
}

export interface RagDemoPreset {
  id: string;
  label: string;
  query: string;
  latencyMs: number;
  confidence: string;
  answer: string;
  citations: DemoCitation[];
}

export interface ToastNotice {
  id: number;
  title: string;
  message: string;
  tone: "success" | "info";
}
