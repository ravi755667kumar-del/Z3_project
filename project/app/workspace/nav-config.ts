export type NavItemId =
  | "overview"
  | "history"
  | "inbox"
  | "calendar"
  | "meet"
  | "docs"
  | "drive"
  | "sheets"
  | "analytics"
  | "integrations"
  | "settings";

export interface WorkspaceNavItem {
  id: NavItemId;
  label: string;
  href: string;
  group: "WORKSPACE" | "CONNECTED APPS" | "SYSTEM";
  subtitle: string;
  badge?: string;
}

export const workspaceNavItems: WorkspaceNavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/workspace",
    group: "WORKSPACE",
    subtitle: "Your daily flow, summarized and synced",
  },
  {
    id: "history",
    label: "History",
    href: "/workspace/history",
    group: "WORKSPACE",
    subtitle: "Emails, Calendar bookings, Meet & Docs log by date and time",
  },
  {
    id: "inbox",
    label: "Inbox",
    href: "/workspace/inbox",
    group: "CONNECTED APPS",
    subtitle: "Gmail threads triaged with AI-drafted replies",
    badge: "4",
  },
  {
    id: "calendar",
    label: "Calendar",
    href: "/workspace/calendar",
    group: "CONNECTED APPS",
    subtitle: "Google Calendar & Meet schedule optimization",
  },
  {
    id: "meet",
    label: "Google Meet",
    href: "/workspace/meet",
    group: "CONNECTED APPS",
    subtitle: "Instant Google Meet rooms, links, and call history",
  },
  {
    id: "docs",
    label: "Google Docs",
    href: "/workspace/docs",
    group: "CONNECTED APPS",
    subtitle: "Create, sync, and append notes in Google Docs",
  },
  {
    id: "drive",
    label: "Drive",
    href: "/workspace/drive",
    group: "CONNECTED APPS",
    subtitle: "Organized docs, proposals, and meeting notes",
  },
  {
    id: "sheets",
    label: "Sheets",
    href: "/workspace/sheets",
    group: "CONNECTED APPS",
    subtitle: "Live metrics and automated spreadsheet syncs",
  },
  {
    id: "analytics",
    label: "Analytics",
    href: "/workspace/analytics",
    group: "SYSTEM",
    subtitle: "Matplotlib & Seaborn insights across your business",
  },
  {
    id: "integrations",
    label: "Integrations",
    href: "/workspace/integrations",
    group: "SYSTEM",
    subtitle: "Manage Google Workspace app connections via gws CLI",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/workspace/settings",
    group: "SYSTEM",
    subtitle: "Agent autonomy, notifications, and preferences",
  },
];

export const workspaceNavGroups: WorkspaceNavItem["group"][] = [
  "WORKSPACE",
  "CONNECTED APPS",
  "SYSTEM",
];
