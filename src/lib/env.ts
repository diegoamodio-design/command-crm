/**
 * Central, type-safe environment access for Legacy Command CRM.
 *
 * Design rules:
 *  - NEVER throws at import time. Missing AWS variables are expected during
 *    local development, so the app must boot without them.
 *  - AWS service wrappers (S3, SES, Cognito) check the `is*Configured()`
 *    helpers and degrade gracefully (mock/no-op) when not configured.
 *  - No secrets are hardcoded; everything comes from process.env, which in
 *    production should be injected from AWS Secrets Manager.
 */

const str = (v: string | undefined, fallback = "") => (v && v.trim() ? v.trim() : fallback);

export const env = {
  databaseUrl: str(process.env.DATABASE_URL),
  appUrl: str(process.env.NEXT_PUBLIC_APP_URL, "http://localhost:3000"),
  nodeEnv: str(process.env.NODE_ENV, "development"),
  isProduction: process.env.NODE_ENV === "production",

  aws: {
    region: str(process.env.AWS_REGION, "us-east-1"),
    accessKeyId: str(process.env.AWS_ACCESS_KEY_ID),
    secretAccessKey: str(process.env.AWS_SECRET_ACCESS_KEY),

    s3Bucket: str(process.env.S3_BUCKET_NAME),
    s3DocumentsPrefix: str(process.env.S3_DOCUMENTS_PREFIX, "documents/"),

    cognitoUserPoolId: str(process.env.COGNITO_USER_POOL_ID),
    cognitoClientId: str(process.env.COGNITO_CLIENT_ID),
    cognitoRegion: str(process.env.COGNITO_REGION, str(process.env.AWS_REGION, "us-east-1")),

    sesFromEmail: str(process.env.SES_FROM_EMAIL),
  },
} as const;

/** True when an S3 bucket is configured for document storage. */
export const isS3Configured = () => Boolean(env.aws.s3Bucket);

/** True when SES has a verified from-address configured. */
export const isSesConfigured = () => Boolean(env.aws.sesFromEmail);

/** True when a Cognito user pool + client are configured. */
export const isCognitoConfigured = () =>
  Boolean(env.aws.cognitoUserPoolId && env.aws.cognitoClientId);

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
