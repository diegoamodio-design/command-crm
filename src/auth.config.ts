import type { NextAuthConfig } from "next-auth";
import { env } from "@/lib/env";

/**
 * Edge-safe Auth.js config — imported by `src/middleware.ts` and spread into
 * the full config in `src/auth.ts`. MUST NOT import Prisma or Node-only code:
 * the middleware runs on the edge runtime and only decodes/reads the JWT.
 *
 * Provider list is intentionally empty here; the real providers (Credentials /
 * Cognito) are added in `src/auth.ts` where Node APIs are available.
 */
export const authConfig = {
  secret: env.auth.secret || undefined,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    // Edge-safe: pass the token through unchanged. Role/id are written onto the
    // token at sign-in by the `jwt` callback in src/auth.ts (Node runtime).
    jwt({ token }) {
      return token;
    },
    // Edge-safe: project token claims onto the session (no DB access).
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) ?? session.user.id;
        session.user.role = (token.role as string) ?? "Executive Viewer";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

export default authConfig;
