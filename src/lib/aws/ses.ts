/**
 * SES transactional email wrapper.
 *
 * STATUS: SCAFFOLDED. Real AWS SDK v3 calls, but email is OPTIONAL locally.
 * When `SES_FROM_EMAIL` is not set, `sendEmail` logs the message to the console
 * and returns `{ sent: false, mock: true }` instead of sending — so local dev
 * never sends real email and needs no AWS credentials.
 *
 * Higher-level helpers (quote / follow-up / notification emails) are provided
 * as the integration surface. NOT YET WIRED into any workflow — sending is a
 * later pass. Do not assume customers receive email until that work is done.
 */
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import { env, isSesConfigured, awsClientConfig } from "@/lib/env";

let _client: SESClient | null = null;
function client() {
  if (!_client) _client = new SESClient(awsClientConfig());
  return _client;
}

export type EmailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
};

export async function sendEmail({ to, subject, html, text }: EmailInput) {
  const toAddresses = Array.isArray(to) ? to : [to];

  if (!isSesConfigured()) {
    console.info(`[ses] not configured — would send "${subject}" to ${toAddresses.join(", ")}`);
    return { sent: false, mock: true as const };
  }

  await client().send(
    new SendEmailCommand({
      Source: env.aws.sesFromEmail,
      Destination: { ToAddresses: toAddresses },
      Message: {
        Subject: { Data: subject },
        Body: {
          Html: { Data: html },
          ...(text ? { Text: { Data: text } } : {}),
        },
      },
    }),
  );
  return { sent: true, mock: false as const };
}

// ── Higher-level templated helpers (scaffolds) ──────────────────────────────

export function sendQuoteEmail(to: string, quoteNumber: string, route: string, total: string) {
  return sendEmail({
    to,
    subject: `Your Legacy Aviation quote ${quoteNumber}`,
    html: `<p>Dear client,</p><p>Please find your private aviation quote <strong>${quoteNumber}</strong> for <strong>${route}</strong>, total <strong>${total}</strong>.</p><p>— Legacy Aviation Group</p>`,
  });
}

export function sendFollowUpEmail(to: string, name: string, message: string) {
  return sendEmail({
    to,
    subject: `Following up — Legacy Aviation Group`,
    html: `<p>Dear ${name},</p><p>${message}</p><p>— Legacy Aviation Group</p>`,
  });
}

export function sendNotificationEmail(to: string, title: string, body: string) {
  return sendEmail({ to, subject: title, html: `<p>${body}</p>` });
}
