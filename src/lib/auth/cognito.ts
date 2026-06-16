/**
 * Amazon Cognito configuration helpers.
 *
 * Sign-in is now handled by Auth.js (NextAuth v5) via the Cognito provider in
 * `src/auth.ts`. This module just exposes the derived Cognito endpoints for
 * reference and for token verification utilities if needed later. Values come
 * from `src/lib/env.ts` (env.cognito).
 *
 * Auth is enforced (middleware + session helpers); see `src/auth.ts`,
 * `src/middleware.ts`, and `src/lib/auth/session.ts`.
 */
import { env, isCognitoConfigured } from "@/lib/env";

export const cognito = {
  configured: isCognitoConfigured(),
  region: env.cognito.region,
  userPoolId: env.cognito.userPoolId,
  clientId: env.cognito.clientId,
  /** OIDC issuer used by the Auth.js Cognito provider and for token validation. */
  issuer: env.cognito.issuer,
  /** JWKS endpoint to verify ID/access tokens (use with `jose` if doing manual verification). */
  get jwksUri() {
    return env.cognito.issuer ? `${env.cognito.issuer}/.well-known/jwks.json` : "";
  },
};

/** Build the Cognito Hosted UI logout URL (needs a Hosted UI domain configured). */
export function buildHostedLogoutUrl(hostedDomain: string, logoutUri: string) {
  const p = new URLSearchParams({ client_id: cognito.clientId, logout_uri: logoutUri });
  return `${hostedDomain}/logout?${p.toString()}`;
}
