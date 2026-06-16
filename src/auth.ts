import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Cognito from "next-auth/providers/cognito";
import type { Provider } from "next-auth/providers";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { env, isCognitoConfigured, isLocalAuthEnabled } from "@/lib/env";

const DEFAULT_ROLE = "Executive Viewer"; // least-privilege fallback

const providers: Provider[] = [];
const authSecretReady = !env.isProduction || Boolean(env.auth.secret);

// PRODUCTION: real sign-in via Amazon Cognito (enabled when configured).
if (authSecretReady && isCognitoConfigured()) {
  providers.push(
    Cognito({
      clientId: env.cognito.clientId,
      clientSecret: env.cognito.clientSecret || undefined,
      issuer: env.cognito.issuer,
    }),
  );
}

// LOCAL / DEMO: credentials sign-in against seeded users. Enabled only outside
// production; never a production fallback.
if (authSecretReady && isLocalAuthEnabled()) {
  providers.push(
    Credentials({
      id: "local",
      name: "Local demo",
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").trim().toLowerCase();
        const password = String(credentials?.password ?? "");
        if (!email || password !== env.auth.localPassword) return null;
        const user = await prisma.user.findFirst({ where: { email, active: true } });
        if (!user) return null;
        return { id: user.id, email: user.email, name: user.name, role: user.role };
      },
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,
    // Node runtime (auth route handler): attach id + role to the token. For
    // Cognito users (no role from the IdP) we resolve the role from the DB.
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as { id?: string }).id ?? token.id;
        token.role = (user as { role?: string }).role ?? token.role;
      }
      if (token.email && !token.role) {
        const db = await prisma.user.findUnique({ where: { email: token.email } });
        token.role = db?.role ?? DEFAULT_ROLE;
        token.id = db?.id ?? token.id;
      }
      return token;
    },
  },
});
