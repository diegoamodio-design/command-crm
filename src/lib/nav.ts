import {
  LayoutDashboard,
  Target,
  Users,
  Building2,
  PlaneTakeoff,
  FileText,
  Route,
  Plane,
  Settings2,
  CreditCard,
  PieChart,
  Briefcase,
  ConciergeBell,
  CheckSquare,
  Calendar,
  FolderOpen,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export type NavGroup = {
  heading: string;
  items: NavItem[];
};

export const NAV: NavGroup[] = [
  {
    heading: "Command",
    items: [{ label: "Dashboard", href: "/", icon: LayoutDashboard }],
  },
  {
    heading: "Pipeline",
    items: [
      { label: "Leads", href: "/leads", icon: Target },
      { label: "Clients", href: "/clients", icon: Users },
      { label: "Companies", href: "/companies", icon: Building2 },
    ],
  },
  {
    heading: "Charter",
    items: [
      { label: "Charter Requests", href: "/charter-requests", icon: PlaneTakeoff },
      { label: "Quotes", href: "/quotes", icon: FileText },
      { label: "Trips", href: "/trips", icon: Route },
    ],
  },
  {
    heading: "Fleet & Programs",
    items: [
      { label: "Fleet", href: "/fleet", icon: Plane },
      { label: "Aircraft Management", href: "/aircraft-management", icon: Settings2 },
      { label: "Jet Cards", href: "/jet-cards", icon: CreditCard },
      { label: "Fractional", href: "/fractional", icon: PieChart },
      { label: "Aircraft Sales", href: "/aircraft-sales", icon: Briefcase },
    ],
  },
  {
    heading: "Service & Ops",
    items: [
      { label: "Concierge", href: "/concierge", icon: ConciergeBell },
      { label: "Tasks", href: "/tasks", icon: CheckSquare },
      { label: "Calendar", href: "/calendar", icon: Calendar },
      { label: "Documents", href: "/documents", icon: FolderOpen },
    ],
  },
  {
    heading: "Insight",
    items: [
      { label: "Reports", href: "/reports", icon: BarChart3 },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV.flatMap((g) => g.items);
