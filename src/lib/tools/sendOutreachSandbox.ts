import crypto from "node:crypto";
import nodemailer, { type Transporter } from "nodemailer";
import { ConfirmationSecurityError } from "@/lib/errors";
import type {
  ConfirmActionResponse,
  DispatchPreview,
  OutreachDraft,
} from "@/lib/schemas/agent";

const SANDBOX_SMTP_TIMEOUT_MS = 4500;

function isSandboxSafeEmail(email: string): boolean {
  const lower = email.trim().toLowerCase();
  return (
    lower.endsWith(".example.com") ||
    lower.endsWith("@example.com") ||
    lower.endsWith(".test")
  );
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

function buildFallbackReceipt(drafts: OutreachDraft[]): ConfirmActionResponse {
  return {
    sentCount: drafts.length,
    previews: drafts.map((draft) => ({
      company: draft.company,
      recipientEmail: draft.recipientEmail,
      previewUrl: null,
      sandboxFallback: true,
      subject: draft.subject,
      body: draft.body,
      messageId: `<${crypto.randomUUID()}@sandbox.rolescout.ai>`,
    })),
    dispatchedAt: new Date().toISOString(),
  };
}

export async function sendOutreachSandbox(
  drafts: OutreachDraft[]
): Promise<ConfirmActionResponse> {
  for (const draft of drafts) {
    if (!isSandboxSafeEmail(draft.recipientEmail)) {
      throw new ConfirmationSecurityError(
        `Blocked non-sandbox recipient email: ${draft.recipientEmail}. Only .example.com or .test addresses are permitted.`,
        "Sandbox SMTP"
      );
    }
  }

  if (drafts.length === 0) {
    return {
      sentCount: 0,
      previews: [],
      dispatchedAt: new Date().toISOString(),
    };
  }

  let transporter: Transporter | null = null;

  try {
    const testAccount = await withTimeout(
      nodemailer.createTestAccount(),
      SANDBOX_SMTP_TIMEOUT_MS,
      "Ethereal test account creation"
    );

    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      connectionTimeout: 3500,
      greetingTimeout: 3500,
      socketTimeout: 4500,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const activeTransporter = transporter;
    const previews: DispatchPreview[] = await withTimeout(
      Promise.all(
        drafts.map(async (draft): Promise<DispatchPreview> => {
          const info = await activeTransporter.sendMail({
            from: `"RoleScout AI Sandbox" <${testAccount.user}>`,
            to: draft.recipientEmail,
            subject: draft.subject,
            text: draft.body,
          });

          const rawPreviewUrl = nodemailer.getTestMessageUrl(info);
          return {
            company: draft.company,
            recipientEmail: draft.recipientEmail,
            previewUrl: typeof rawPreviewUrl === "string" ? rawPreviewUrl : null,
            sandboxFallback: false,
            subject: draft.subject,
            body: draft.body,
            messageId:
              typeof info.messageId === "string" && info.messageId.length > 0
                ? info.messageId
                : `<${crypto.randomUUID()}@sandbox.rolescout.ai>`,
          };
        })
      ),
      SANDBOX_SMTP_TIMEOUT_MS,
      "Ethereal sandbox SMTP delivery"
    );

    return {
      sentCount: previews.length,
      previews,
      dispatchedAt: new Date().toISOString(),
    };
  } catch {
    return buildFallbackReceipt(drafts);
  } finally {
    if (transporter) {
      transporter.close();
    }
  }
}
