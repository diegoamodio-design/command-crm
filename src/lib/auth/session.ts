import { NextResponse } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export type SessionUser = {
  id: string;
  role: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

// ─────────────────────────── role predicates (pure) ───────────────────────────
// Roles: Admin | Executive Viewer | Sales Advisor | Charter Coordinator |
//        Aircraft Manager | Concierge Coordinator | Finance/Admin | Operations Team

export const isAdmin = (role?: string) => role === "Admin";

/** Everyone authenticated can view. */
export const canView = (_role?: string) => true;

/** All roles can edit except the read-only Executive Viewer. */
export const canEdit = (role?: string) => Boolean(role) && role !== "Executive Viewer";

/** Destructive actions are Admin-only for now. */
export const canDelete = (role?: string) => role === "Admin";

export const canManageDocuments = (role?: string) =>
  ["Admin", "Charter Coordinator", "Finance/Admin", "Aircraft Manager", "Operations Team"].includes(role ?? "");

export const canApproveQuotes = (role?: string) =>
  ["Admin", "Sales Advisor", "Charter Coordinator"].includes(role ?? "");

// ─────────────────────────── session accessors ───────────────────────────

/** Current session user, or null if unauthenticated. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  return session?.user ? (session.user as SessionUser) : null;
}

/**
 * For SERVER COMPONENTS / pages: return the user or redirect to /login.
 * (Middleware already guards pages; this is defense-in-depth + typing.)
 */
export async function requireAuth(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

// ─────────────────────────── API route guards ───────────────────────────
// Usage in a route handler:
//   const guard = await requireApiAuth();
//   if (guard instanceof NextResponse) return guard;
//   // guard is the authenticated SessionUser

/** Require authentication. Returns the user, or a 401 NextResponse. */
export async function requireApiAuth(): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return user;
}

/** Require one of `roles`. Returns the user, or a 401/403 NextResponse. */
export async function requireRole(roles: string[]): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!roles.includes(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return user;
}

/** Require a capability predicate. Returns the user, or a 401/403 NextResponse. */
export async function requireCapability(
  can: (role?: string) => boolean,
): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(user.role)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return user;
}
