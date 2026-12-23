import type { NavItemId } from "../nav-config";

export function NavIcon({ id }: { id: NavItemId }) {
  const shared = {
    viewBox: "0 0 20 20",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (id) {
    case "overview":
      return (
        <svg {...shared}>
          <rect x="3" y="3" width="6" height="6" rx="1.5" />
          <rect x="11" y="3" width="6" height="6" rx="1.5" />
          <rect x="3" y="11" width="6" height="6" rx="1.5" />
          <rect x="11" y="11" width="6" height="6" rx="1.5" />
        </svg>
      );
    case "history":
      return (
        <svg {...shared}>
          <circle cx="10" cy="10" r="7" />
          <path d="M10 6v4l2.8 1.8" />
        </svg>
      );
    case "inbox":
      return (
        <svg {...shared}>
          <rect x="2.5" y="4" width="15" height="12" rx="2" />
          <path d="m3.5 5.5 6.5 5 6.5-5" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...shared}>
          <rect x="3" y="4" width="14" height="13" rx="2" />
          <path d="M6.5 2.5v3M13.5 2.5v3M3 8.5h14" />
        </svg>
      );
    case "meet":
      return (
        <svg {...shared}>
          <rect x="2.5" y="5.5" width="10.5" height="9" rx="2" />
          <path d="m13 8.5 4.5-2.5v8L13 11.5" />
        </svg>
      );
    case "docs":
      return (
        <svg {...shared}>
          <path d="M5 2.75h6.5L15 6.25v10A1.5 1.5 0 0 1 13.5 17.75h-8.5A1.5 1.5 0 0 1 3.5 16.25v-12A1.5 1.5 0 0 1 5 2.75Z" />
          <path d="M6.5 9.5h7M6.5 12.5h7M6.5 15h4.5" />
        </svg>
      );
    case "drive":
      return (
        <svg {...shared}>
          <path d="M3 5.5A1.5 1.5 0 0 1 4.5 4h3.6l1.8 2H15.5A1.5 1.5 0 0 1 17 7.5v7A1.5 1.5 0 0 1 15.5 16h-11A1.5 1.5 0 0 1 3 14.5z" />
        </svg>
      );
    case "sheets":
      return (
        <svg {...shared}>
          <rect x="3.5" y="3" width="13" height="14" rx="2" />
          <path d="M3.5 8h13M3.5 12.5h13M9 8v9" />
        </svg>
      );
    case "analytics":
      return (
        <svg {...shared}>
          <path d="M3.5 15.5h13M5.5 12.5l3.5-4 3 2.5 4.5-6" />
        </svg>
      );
    case "integrations":
      return (
        <svg {...shared}>
          <circle cx="5.5" cy="5.5" r="2.2" />
          <circle cx="14.5" cy="5.5" r="2.2" />
          <circle cx="10" cy="14.5" r="2.2" />
          <path d="m7.3 7.1 1.7 5.2M12.7 7.1 11 12.3M7.7 5.5h4.6" />
        </svg>
      );
    case "settings":
      return (
        <svg {...shared}>
          <circle cx="10" cy="10" r="2.6" />
          <path d="M10 3v2M10 15v2M3 10h2M15 10h2M5.05 5.05l1.4 1.4M13.55 13.55l1.4 1.4M14.95 5.05l-1.4 1.4M6.45 13.55l-1.4 1.4" />
        </svg>
      );
  }
}
