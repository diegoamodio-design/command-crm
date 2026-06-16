/**
 * Central, type-safe environment access for Legacy Command CRM.
 *
 * Design rules:
 *  - NEVER throws at import time. Missing AWS/Cognito variables are expected
 *    during local development, so the app must boot without them.
 *  - AWS service wrappers (S3, SES) and auth degrade gracefully when not
 *    configured (mock/local), and FAIL CLOSED in production (no insecure
 *    fallback) — see src/auth.ts.
 *  - No secrets are hardcoded; everything comes from process.env, which in
 *    production should be injected from AWS Secrets Manager.
 */

const str = (v: string | undefined, fallback = "") => (v && v.trim() ? v.trim() : fallback);
const isProd = process.env.NODE_ENV === "production";

const cognitoUserPoolId = str(process.env.COGNITO_USER_POOL_ID);
const cognitoRegion = str(process.env.COGNITO_REGION, str(process.env.AWS_REGION, "us-east-1"));
// Issuer can be given directly (COGNITO_ISSUER) or derived from pool + region.
const cognitoIssuer =
  str(process.env.COGNITO_ISSUER) ||
  (cognitoUserPoolId ? `https://cognito-idp.${cognitoRegion}.amazonaws.com/${cognitoUserPoolId}` : "");

export const env = {
  databaseUrl: str(process.env.DATABASE_URL),
  appUrl: str(process.env.NEXT_PUBLIC_APP_URL, "http://localhost:3000"),
  nodeEnv: str(process.env.NODE_ENV, "development"),
  isProduction: isProd,

  auth: {
    // AUTH_SECRET signs the session JWT. In dev we fall back to a static
    // non-secret so local dev works with zero config; in production it MUST be
    // set (auth fails closed otherwise — see src/auth.ts).
    secret: str(process.env.AUTH_SECRET) || (isProd ? "" : "legacy-command-dev-secret-do-not-use-in-prod"),
    // Local credentials sign-in (mock auth). Enabled only outside production by
    // default; never enabled in production unless ALLOW_LOCAL_AUTH=true.
    localEnabled: !isProd || str(process.env.ALLOW_LOCAL_AUTH) === "true",
    localPassword: str(process.env.LOCAL_DEV_PASSWORD, "demo"),
  },

  cognito: {
    clientId: str(process.env.COGNITO_CLIENT_ID),
    clientSecret: str(process.env.COGNITO_CLIENT_SECRET),
    issuer: cognitoIssuer,
    userPoolId: cognitoUserPoolId,
    region: cognitoRegion,
  },

  aws: {
    region: str(process.env.AWS_REGION, "us-east-1"),
    accessKeyId: str(process.env.AWS_ACCESS_KEY_ID),
    secretAccessKey: str(process.env.AWS_SECRET_ACCESS_KEY),
    s3Bucket: str(process.env.S3_BUCKET_NAME),
    s3DocumentsPrefix: str(process.env.S3_DOCUMENTS_PREFIX, "documents/"),
    sesFromEmail: str(process.env.SES_FROM_EMAIL),
  },
} as const;

/** True when Cognito is configured for real production sign-in. */
export const isCognitoConfigured = () => Boolean(env.cognito.clientId && env.cognito.issuer);

/** True when local (mock) credentials sign-in is available. */
export const isLocalAuthEnabled = () => env.auth.localEnabled;

/** True when an S3 bucket is configured for document storage. */
export const isS3Configured = () => Boolean(env.aws.s3Bucket);

/** True when SES has a verified from-address configured. */
export const isSesConfigured = () => Boolean(env.aws.sesFromEmail);

/**
 * Shared AWS client config. When explicit keys are absent (the production
 * recommendation — use an IAM task role instead), the SDK falls back to the
 * default credential provider chain automatically.
 */
export function awsClientConfig() {
  const base: { region: string; credentials?: { accessKeyId: string; secretAccessKey: string } } = {
    region: env.aws.region,
  };
  if (env.aws.accessKeyId && env.aws.secretAccessKey) {
    base.credentials = {
      accessKeyId: env.aws.accessKeyId,
      secretAccessKey: env.aws.secretAccessKey,
    };
  }
  return base;
}
