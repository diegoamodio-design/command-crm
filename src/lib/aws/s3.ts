/**
 * S3 document storage wrapper.
 *
 * STATUS: SCAFFOLDED. The functions are real (AWS SDK v3), but S3 is OPTIONAL
 * for local development. When `S3_BUCKET_NAME` is not set, the helpers return
 * mock URLs and never touch the network, so `npm run dev` works with no AWS
 * credentials.
 *
 * Direction (see README → Document storage):
 *  - Document METADATA lives in PostgreSQL (the `Document` model).
 *  - Actual FILES live in S3 under `S3_DOCUMENTS_PREFIX`.
 *  - Uploads/downloads use short-lived PRE-SIGNED URLs so the browser talks to
 *    S3 directly and the app server never proxies file bytes.
 *
 * NOT YET WIRED into the Documents UI — this is the integration surface for a
 * later pass. Do not assume files are actually stored until that work is done.
 */
import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env, isS3Configured, awsClientConfig } from "@/lib/env";

let _client: S3Client | null = null;
function client() {
  if (!_client) _client = new S3Client(awsClientConfig());
  return _client;
}

/** Build the object key for a document, namespaced under the documents prefix. */
export function documentKey(fileName: string, id: string) {
  const safe = fileName.replace(/[^\w.\-]/g, "_");
  return `${env.aws.s3DocumentsPrefix}${id}/${safe}`;
}

/**
 * Pre-signed URL the browser can PUT a file to directly.
 * Returns a mock URL when S3 is not configured (local dev).
 */
export async function getUploadUrl(key: string, contentType: string, expiresIn = 900) {
  if (!isS3Configured()) {
    return { url: `https://mock-s3.local/${key}`, mock: true as const };
  }
  const url = await getSignedUrl(
    client(),
    new PutObjectCommand({ Bucket: env.aws.s3Bucket, Key: key, ContentType: contentType }),
    { expiresIn },
  );
  return { url, mock: false as const };
}

/**
 * Pre-signed URL the browser can GET a file from directly.
 * Returns a mock URL when S3 is not configured (local dev).
 */
export async function getDownloadUrl(key: string, expiresIn = 900) {
  if (!isS3Configured()) {
    return { url: `https://mock-s3.local/${key}`, mock: true as const };
  }
  const url = await getSignedUrl(
    client(),
    new GetObjectCommand({ Bucket: env.aws.s3Bucket, Key: key }),
    { expiresIn },
  );
  return { url, mock: false as const };
}

/** Delete an object. No-op (logged) when S3 is not configured. */
export async function deleteObject(key: string) {
  if (!isS3Configured()) {
    console.warn(`[s3] not configured — skipping delete of ${key}`);
    return { deleted: false, mock: true as const };
  }
  await client().send(new DeleteObjectCommand({ Bucket: env.aws.s3Bucket, Key: key }));
  return { deleted: true, mock: false as const };
}
