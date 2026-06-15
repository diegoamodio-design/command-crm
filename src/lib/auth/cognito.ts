/**
 * Amazon Cognito authentication — SCAFFOLD ONLY.
 *
 * ⚠️  IMPORTANT: The app does NOT currently enforce authentication. The
 * `/login` page is a demo door (it links to `/` without a session) and every
 * route is publicly reachable. This file prepares the Cognito integration but
 * does not implement it. Do not make security claims based on this file alone.
 *
 * What exists in the data model already:
 *  - Prisma `User` model with a `role` field (Admin, Executive Viewer, Sales
 *    Advisor, Charter Coordinator, Aircraft Manager, Concierge Coordinator,
 *    Finance/Admin). Cognito users should be mapped onto these.
 *
 * Exact next steps to make auth REAL (a focused later pass):
 *  1. Create a Cognito User Pool + App Client; set COGNITO_* env vars.
 *  2. Add an auth library — recommended: `next-auth` (Auth.js) with the
 *     Cognito provider, OR the Cognito Hosted UI + an OIDC code exchange.
 *  3. Add `middleware.ts` at the project root that protects the `(app)` route
 *     group and redirects unauthenticated requests to `/login`.
 *  4. Replace the demo-user picker on `/login` with the real sign-in flow.
 *  5. In `AppLayout`, read the current user from the verified session instead
 *     of `prisma.user.findFirst({ where: { role: "Admin" } })`.
 *  6. Verify the Cognito ID token (JWT) against the pool's JWKS on every
 *     request — use `jose` + the JWKS URL below.
 */
import { env, isCognitoConfigured } from "@/lib/env";

export const cognito = {
  configured: isCognitoConfigured(),
  region: env.aws.cognitoRegion,
  userPoolId: env.aws.cognitoUserPoolId,
  clientId: env.aws.cognitoClientId,

  /** OIDC issuer for token validation. */
  get issuer() {
    return `https://cognito-idp.${env.aws.cognitoRegion}.amazonaws.com/${env.aws.cognitoUserPoolId}`;
  },
  /** JWKS endpoint to verify ID/access tokens (use with `jose`). */
  get jwksUri() {
    return `${this.issuer}/.well-known/jwks.json`;
  },
};

/** Build the Cognito Hosted UI login URL (needs a Hosted UI domain configured). */
export function buildHostedLoginUrl(hostedDomain: string, redirectUri: string) {
  const p = new URLSearchParams({
    client_id: cognito.clientId,
    response_type: "code",
    scope: "openid email profile",
    redirect_uri: redirectUri,
  });
  return `${hostedDomain}/login?${p.toString()}`;
}

/** Build the Cognito Hosted UI logout URL. */
export function buildHostedLogoutUrl(hostedDomain: string, logoutUri: string) {
  const p = new URLSearchParams({ client_id: cognito.clientId, logout_uri: logoutUri });
  return `${hostedDomain}/logout?${p.toString()}`;
}

/**
 * Placeholder for verifying a Cognito ID token. Intentionally NOT implemented
 * to avoid a false sense of security. Implement with `jose` + `cognito.jwksUri`
 * in the auth pass described above.
 */
export async function verifyIdToken(_token: string): Promise<never> {
  throw new Error(
    "Cognito token verification is not implemented yet. See src/lib/auth/cognito.ts for the next steps.",
  );
}
