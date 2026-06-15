// Portable "enums" + display metadata for Legacy Command CRM.
// Because the DB stores these as plain strings (SQLite/Postgres portable),
// this file is the single source of truth for allowed values, ordering,
// and badge styling.

export const USER_ROLES = [
  "Admin",
  "Executive Viewer",
  "Sales Advisor",
  "Charter Coordinator",
  "Aircraft Manager",
  "Concierge Coordinator",
  "Finance/Admin",
  "Operations Team",
] as const;

export const COMPANY_TYPES = [
  "Business",
  "Family Office",
  "Broker Partner",
  "Vendor",
  "Owner Entity",
] as const;

export const CLIENT_TYPES = [
  "Prospect",
  "Charter Client",
  "Jet Card Member",
  "Fractional Prospect",
  "Aircraft Owner",
  "Aircraft Sales Prospect",
  "VIP",
] as const;

export const CLIENT_STATUSES = ["Active", "Prospect", "VIP", "Inactive"] as const;

export const LEAD_TYPES = [
  "Charter",
  "Jet Card",
  "Fractional Ownership",
  "Aircraft Management",
  "Aircraft Sales",
  "Concierge",
] as const;

export const LEAD_SOURCES = [
  "Website",
  "Referral",
  "Event",
  "Partner",
  "Existing Client",
  "Social",
  "Manual",
] as const;

export const LEAD_STAGES = [
  "New Inquiry",
  "Qualified",
  "Consultation Scheduled",
  "Needs Quote",
  "Quote Sent",
  "Negotiating",
  "Won",
  "Lost",
  "Nurture",
] as const;

export const PRIORITIES = ["Low", "Medium", "High", "VIP"] as const;

export const CHARTER_TRIP_TYPES = ["One Way", "Round Trip", "Multi City"] as const;

export const CHARTER_STATUSES = [
  "Intake",
  "Aircraft Match",
  "Quote",
  "Contract Payment",
  "Concierge",
  "Flight Ready",
  "Completed",
  "Cancelled",
] as const;

export const QUOTE_STATUSES = [
  "Draft",
  "Sent",
  "Viewed",
  "Approved",
  "Declined",
  "Expired",
] as const;

export const TRIP_STATUSES = [
  "Requested",
  "Quoted",
  "Confirmed",
  "In Progress",
  "Completed",
  "Cancelled",
] as const;

export const AIRCRAFT_CATEGORIES = [
  "Light Jet",
  "Premium Light Jet",
  "Mid Jet",
  "Super Mid Jet",
  "Premium Super Mid Jet",
  "Heavy Jet",
  "Premium Long Range Heavy Jet",
] as const;

export const AIRCRAFT_AVAILABILITY = [
  "Available",
  "On Trip",
  "Maintenance",
  "Owner Use",
  "Unavailable",
] as const;

export const MAINTENANCE_STATUSES = ["Current", "Due Soon", "Overdue"] as const;

export const JETCARD_TIERS = ["Founders", "Signature", "Elite", "Classic"] as const;

export const JETCARD_STATUSES = [
  "Active",
  "Low Hours",
  "Renewal Soon",
  "Expired",
] as const;

export const FRACTIONAL_STAGES = [
  "New Interest",
  "Consultation",
  "Proposal",
  "Agreement",
  "Active Owner",
  "Lost",
] as const;

export const SALES_STAGES = [
  "New Interest",
  "Needs Aircraft Match",
  "Aircraft Shortlist",
  "Due Diligence",
  "Offer Negotiation",
  "Contract",
  "Pre Purchase Inspection",
  "Closing",
  "Delivery Post Sale",
] as const;

export const CONCIERGE_TYPES = [
  "Catering",
  "Ground Transportation",
  "Hotel",
  "Yachting",
  "Golf",
  "Culinary Experience",
  "VIP Event",
  "Pet Travel",
  "Security",
  "Special Request",
] as const;

export const CONCIERGE_STATUSES = [
  "New",
  "In Progress",
  "Waiting Vendor",
  "Confirmed",
  "Completed",
  "Cancelled",
] as const;

export const TASK_STATUSES = ["Open", "In Progress", "Completed", "Cancelled"] as const;

export const TASK_TYPES = [
  "Call client",
  "Send quote",
  "Follow up on quote",
  "Collect documents",
  "Confirm catering",
  "Confirm ground transport",
  "Review aircraft availability",
  "Schedule maintenance",
  "Send renewal reminder",
  "Post-flight follow-up",
] as const;

export const DOCUMENT_TYPES = [
  "Agreement",
  "Invoice",
  "ID",
  "Passport",
  "Passenger Manifest",
  "Aircraft Document",
  "Compliance",
  "Contract",
  "NDA",
  "Quote",
  "Other",
] as const;

export const DOCUMENT_STATUSES = [
  "Current",
  "Missing",
  "Expiring Soon",
  "Expired",
] as const;

export const MANAGEMENT_STATUSES = [
  "Active",
  "Onboarding",
  "Paused",
  "Offboarding",
] as const;

// ─────────────────────────── Badge styling ───────────────────────────
// Tailwind class sets keyed by status / priority value.

type BadgeTone = {
  bg: string;
  text: string;
  ring?: string;
  dot?: string;
};

const TONE = {
  neutral: { bg: "bg-charcoal-100/60", text: "text-charcoal-700", dot: "bg-charcoal-400" },
  slate: { bg: "bg-slate-100", text: "text-slate-700", dot: "bg-slate-400" },
  navy: { bg: "bg-navy-50", text: "text-navy-700", dot: "bg-navy-500" },
  gold: { bg: "bg-champagne-50", text: "text-champagne-700", dot: "bg-champagne-500" },
  green: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  amber: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  red: { bg: "bg-rose-50", text: "text-rose-700", dot: "bg-rose-500" },
  blue: { bg: "bg-sky-50", text: "text-sky-700", dot: "bg-sky-500" },
  violet: { bg: "bg-violet-50", text: "text-violet-700", dot: "bg-violet-500" },
} satisfies Record<string, BadgeTone>;

type ToneKey = keyof typeof TONE;

const STATUS_TONE: Record<string, ToneKey> = {
  // generic
  Active: "green",
  Inactive: "neutral",
  Prospect: "blue",
  VIP: "gold",
  Completed: "green",
  Cancelled: "neutral",
  Draft: "neutral",
  // lead stages
  "New Inquiry": "blue",
  Qualified: "blue",
  "Consultation Scheduled": "violet",
  "Needs Quote": "amber",
  "Quote Sent": "amber",
  Negotiating: "violet",
  Won: "green",
  Lost: "red",
  Nurture: "slate",
  // quote
  Sent: "blue",
  Viewed: "violet",
  Approved: "green",
  Declined: "red",
  Expired: "red",
  // charter / trip
  Intake: "blue",
  "Aircraft Match": "violet",
  Quote: "amber",
  "Contract Payment": "amber",
  Concierge: "violet",
  "Flight Ready": "green",
  Requested: "blue",
  Quoted: "amber",
  Confirmed: "green",
  "In Progress": "violet",
  // aircraft
  Available: "green",
  "On Trip": "blue",
  Maintenance: "amber",
  "Owner Use": "violet",
  Unavailable: "neutral",
  Current: "green",
  "Due Soon": "amber",
  Overdue: "red",
  // jet card
  "Low Hours": "amber",
  "Renewal Soon": "amber",
  // concierge
  New: "blue",
  "Waiting Vendor": "amber",
  // docs
  Missing: "red",
  "Expiring Soon": "amber",
  // management
  Onboarding: "blue",
  Paused: "amber",
  Offboarding: "neutral",
  // tasks
  Open: "blue",
};

const PRIORITY_TONE: Record<string, ToneKey> = {
  Low: "slate",
  Medium: "blue",
  High: "amber",
  VIP: "gold",
  Urgent: "red",
};

export function statusTone(value: string): BadgeTone {
  return TONE[STATUS_TONE[value] ?? "neutral"];
}

export function priorityTone(value: string): BadgeTone {
  return TONE[PRIORITY_TONE[value] ?? "neutral"];
}
