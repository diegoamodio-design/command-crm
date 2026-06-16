import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";

// Edge-safe Auth.js instance (no providers/Prisma) — only decodes the JWT.
const { auth } = NextAuth(authConfig);

// Routes reachable without a session.
const PUBLIC_PATHS = ["/login"];

export default auth((req) => {
  const { nextUrl } = req;
  const path = nextUrl.pathname;
  const isAuthed = !!req.auth?.user;

  // Auth.js endpoints must stay open (sign-in/callback/csrf/session).
  if (path.startsWith("/api/auth")) return NextResponse.next();

  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
  if (isAuthed || isPublic) return NextResponse.next();

  // Unauthenticated:
  if (path.startsWith("/api")) {
    // API → 401 JSON (never redirect data calls to an HTML login page).
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // Page → redirect to /login, preserving where they were headed.
  const loginUrl = new URL("/login", nextUrl);
  if (path !== "/") loginUrl.searchParams.set("callbackUrl", path);
  return NextResponse.redirect(loginUrl);
});

export const config = {
  // Run on everything except Next internals and static asset files.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)"],
};
