import crypto from "crypto";
import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";

const DEFAULT_BRAND_NAME = "HavenUSA Stays";
const DEFAULT_SITE_URL = "https://haven-usa-stays.vercel.app";

export interface MailResult {
  sent: boolean;
  mode: "resend" | "smtp" | "preview";
  error?: string;
}

function getBrandName(): string {
  return process.env.SMTP_FROM_NAME?.trim() || DEFAULT_BRAND_NAME;
}

function isSafeReplyToEmail(email: string | undefined): boolean {
  if (!email) return false;
  const trimmed = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return false;
  const domain = trimmed.split("@")[1] || "";
  if (
    domain.endsWith(".local") ||
    domain.endsWith(".localhost") ||
    domain.endsWith(".invalid") ||
    domain.endsWith(".test") ||
    domain === "example.com" ||
    domain === "usastays-concierge.com"
  ) {
    return false;
  }
  return true;
}

function getConfiguredReplyTo(explicit?: string): string | undefined {
  if (isSafeReplyToEmail(explicit)) return explicit?.trim();
  const envReplyTo = process.env.SMTP_REPLY_TO?.trim();
  if (isSafeReplyToEmail(envReplyTo)) return envReplyTo;
  return undefined;
}

function getSiteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || DEFAULT_SITE_URL
  ).replace(/\/+$/, "");
}

function getSmtpUser(): string {
  return process.env.SMTP_USER?.trim() || "";
}

function getSmtpPassword(): string {
  return (process.env.SMTP_PASS || "").replace(/\s+/g, "").trim();
}

function getSmtpFromAddress(): string {
  return process.env.SMTP_FROM_EMAIL?.trim() || getSmtpUser();
}

function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL?.trim() || getSmtpUser();
}

function getResendApiKey(): string {
  return process.env.RESEND_API_KEY?.trim() || "";
}

function getResendFrom(): string {
  return process.env.EMAIL_FROM?.trim() || "";
}

export function isSmtpConfigured(): boolean {
  return Boolean(getSmtpUser() && getSmtpPassword());
}

export function isResendConfigured(): boolean {
  return Boolean(getResendApiKey() && getResendFrom());
}

export function isEmailDeliveryConfigured(): boolean {
  return isResendConfigured() || isSmtpConfigured();
}

function createTransporter() {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const user = getSmtpUser();
  const pass = getSmtpPassword();

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getInlineBrandAttachments(): Array<{
  filename: string;
  content: Buffer;
  cid: string;
  contentType: string;
}> {
  const baseDir = path.join(
    process.cwd(),
    "public",
    "sites",
    "airbnb",
    "email"
  );
  const files = [
    { file: "business-avatar.png", cid: "business-avatar" },
    { file: "verified-badge.png", cid: "verified-badge" },
  ];

  const out: Array<{
    filename: string;
    content: Buffer;
    cid: string;
    contentType: string;
  }> = [];

  for (const item of files) {
    try {
      const fullPath = path.join(baseDir, item.file);
      if (fs.existsSync(fullPath)) {
        out.push({
          filename: item.file,
          content: fs.readFileSync(fullPath),
          cid: item.cid,
          contentType: "image/png",
        });
      }
    } catch {
      // fallback gracefully if file unavailable
    }
  }
  return out;
}

function buildBusinessEmailHtml(params: {
  preheader: string;
  title: string;
  bodyHtml: string;
  useCidImages: boolean;
}): string {
  const brand = escapeHtml(getBrandName());
  const siteUrl = getSiteUrl();
  const avatarSrc = params.useCidImages
    ? "cid:business-avatar"
    : `${siteUrl}/sites/airbnb/email/business-avatar.png`;
  const badgeSrc = params.useCidImages
    ? "cid:verified-badge"
    : `${siteUrl}/sites/airbnb/email/verified-badge.png`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F5F7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#222222;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(params.preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F5F5F7;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E6E6EA;border-radius:18px;overflow:hidden;">
          <tr>
            <td style="padding:22px 26px;border-bottom:1px solid #F0F0F2;background-color:#FFFFFF;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td valign="middle" style="padding-right:12px;">
                    <img src="${avatarSrc}" alt="${brand}" width="44" height="44" style="display:block;width:44px;height:44px;border-radius:50%;border:1px solid #F2D3DB;" />
                  </td>
                  <td valign="middle">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td valign="middle" style="font-size:16px;font-weight:700;color:#222222;line-height:20px;">
                          ${brand}
                        </td>
                        <td valign="middle" style="padding-left:6px;">
                          <img src="${badgeSrc}" alt="Verified Business" width="17" height="17" style="display:block;width:17px;height:17px;" />
                        </td>
                      </tr>
                    </table>
                    <div style="font-size:12px;color:#1574D8;font-weight:600;margin-top:2px;">
                      Verified Business Account &middot; United States
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px;">
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 26px;background-color:#FAFAFB;border-top:1px solid #F0F0F2;font-size:12px;line-height:18px;color:#6E6E73;">
              <strong style="color:#222222;">${brand}</strong> &middot; Official Guest Services<br />
              Need assistance? Visit <a href="${escapeHtml(siteUrl)}" style="color:#1574D8;text-decoration:none;">${escapeHtml(siteUrl.replace(/^https?:\/\//, ""))}</a> &middot; 24/7 Live Property Manager Support.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendMailSafe(options: {
  to: string;
  subject: string;
  text: string;
  title: string;
  preheader: string;
  bodyHtml: string;
  replyTo?: string;
  includeBrandAttachments?: boolean;
}): Promise<MailResult> {
  const brandName = getBrandName();
  const entityRef = crypto.randomUUID();
  const safeReplyTo = getConfiguredReplyTo(options.replyTo);

  // 1. Prefer Resend HTTP API when configured (best custom-domain inbox deliverability)
  if (isResendConfigured()) {
    try {
      const html = buildBusinessEmailHtml({
        preheader: options.preheader,
        title: options.title,
        bodyHtml: options.bodyHtml,
        useCidImages: false,
      });

      const fromField = getResendFrom().includes("<")
        ? getResendFrom()
        : `${brandName} <${getResendFrom()}>`;

      const resendPayload: Record<string, unknown> = {
        from: fromField,
        to: [options.to],
        subject: options.subject,
        text: options.text,
        html,
        headers: {
          "X-Entity-Ref-ID": entityRef,
        },
      };
      if (safeReplyTo) resendPayload.reply_to = safeReplyTo;

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getResendApiKey()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(resendPayload),
      });

      if (res.ok) {
        return { sent: true, mode: "resend" };
      }
      const errText = await res.text();
      console.error("[mailer] Resend API failed:", errText);
    } catch (err) {
      console.error("[mailer] Resend API error:", err);
    }
  }

  // 2. Fallback to SMTP (Gmail / custom domain SMTP)
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      mode: "preview",
      error: "Email delivery credentials are not configured.",
    };
  }

  try {
    const attachments =
      options.includeBrandAttachments !== false
        ? getInlineBrandAttachments()
        : [];
    const useCidImages = attachments.length === 2;

    const html = buildBusinessEmailHtml({
      preheader: options.preheader,
      title: options.title,
      bodyHtml: options.bodyHtml,
      useCidImages,
    });

    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"${brandName}" <${getSmtpFromAddress()}>`,
      to: options.to,
      ...(safeReplyTo ? { replyTo: safeReplyTo } : {}),
      subject: options.subject,
      text: options.text,
      html,
      attachments,
      headers: {
        "X-Entity-Ref-ID": entityRef,
        "Auto-Submitted": "auto-generated",
      },
    });
    return {
      sent: true,
      mode: "smtp",
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send email via SMTP";
    console.error("[mailer] SMTP send failed:", message);
    return {
      sent: false,
      mode: "preview",
      error: message,
    };
  }
}

export async function sendVerificationCodeEmail(params: {
  toEmail: string;
  name?: string;
  code: string;
}): Promise<MailResult> {
  const brand = getBrandName();
  const displayName = params.name?.trim() || "Guest";
  const safeName = escapeHtml(displayName);
  const safeCode = escapeHtml(params.code);

  const subject = `Your 6-digit verification code: ${params.code}`;
  const text = [
    `Hi ${displayName},`,
    "",
    `Your verification code for ${brand} is: ${params.code}`,
    "",
    "Enter this code on the sign-up screen within 10 minutes to verify your account.",
    "If you did not request this code, you can safely ignore this message.",
    "",
    `${brand} · Official Guest Services`,
    `Website: ${getSiteUrl()}`,
  ].join("\n");

  const bodyHtml = `
    <h1 style="margin:0 0 10px;font-size:21px;line-height:28px;color:#222222;">Confirm your email address</h1>
    <p style="margin:0 0 20px;font-size:14.5px;line-height:22px;color:#484848;">
      Hi ${safeName}, enter this 6-digit security code to finish creating your verified account and access 80% deposit booking.
    </p>
    <div style="background-color:#F7F8FA;border:1px solid #E2E5EC;border-radius:14px;padding:20px;text-align:center;margin-bottom:20px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#6E6E73;margin-bottom:8px;">
        One-Time Verification Code
      </div>
      <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:34px;font-weight:700;letter-spacing:9px;color:#111111;">
        ${safeCode}
      </div>
    </div>
    <p style="margin:0;font-size:13px;line-height:20px;color:#6E6E73;">
      This code expires in <strong>10 minutes</strong>. For your security, never share this code with anyone.
    </p>
  `;

  return sendMailSafe({
    to: params.toEmail,
    subject,
    title: "Verify your email address",
    preheader: `Use code ${params.code} within 10 minutes to confirm your account.`,
    text,
    bodyHtml,
  });
}

export async function sendAccountCreatedEmails(params: {
  name: string;
  email: string;
  phone?: string;
}): Promise<{ guestMail: MailResult; adminMail: MailResult }> {
  const brand = getBrandName();
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.email);
  const safePhone = escapeHtml(params.phone || "Not provided");

  const guestMail = await sendMailSafe({
    to: params.email,
    subject: `Welcome to ${brand} — Account Confirmed`,
    title: `Welcome to ${brand}`,
    preheader: "Your verified guest account is active and ready for booking.",
    text: [
      `Hi ${params.name},`,
      "",
      `Your ${brand} account has been verified and activated.`,
      "You can now reserve homes across 28 US cities with 80% deposit checkout, save wishlists, and view your receipts under Trips.",
      "",
      `Website: ${getSiteUrl()}`,
    ].join("\n"),
    bodyHtml: `
      <h1 style="margin:0 0 10px;font-size:21px;line-height:28px;color:#222222;">Welcome, ${safeName}!</h1>
      <p style="margin:0 0 16px;font-size:14.5px;line-height:22px;color:#484848;">
        Your guest account (<strong>${safeEmail}</strong>) is verified and ready. You can now explore 224 verified Superhost stays across 28 US cities, save wishlists, and confirm reservations with 80% deposit checkout.
      </p>
      <a href="${escapeHtml(getSiteUrl())}" style="display:inline-block;padding:12px 22px;background-color:#E31C5F;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;border-radius:10px;">
        Explore US Stays
      </a>
    `,
  });

  const adminEmail = getAdminEmail();
  const adminMail =
    !adminEmail || adminEmail.toLowerCase() === params.email.toLowerCase()
      ? guestMail
      : await sendMailSafe({
          to: adminEmail,
          replyTo: params.email,
          subject: `[New Verified Account] ${params.name}`,
          title: "New Guest Account Registered",
          preheader: `${params.name} (${params.email}) just created a verified account.`,
          text: [
            `A new guest created an account on ${brand}:`,
            `Name: ${params.name}`,
            `Email: ${params.email}`,
            `Phone: ${params.phone || "Not provided"}`,
            `Created At: ${new Date().toISOString()}`,
          ].join("\n"),
          bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:18px;color:#222222;">New Guest Account Registered</h2>
            <p style="margin:4px 0;font-size:14px;"><strong>Name:</strong> ${safeName}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Email:</strong> ${safeEmail}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Phone:</strong> ${safePhone}</p>
          `,
        });

  return { guestMail, adminMail };
}

export async function sendBookingConfirmationEmails(params: {
  confirmationCode: string;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  guestLocation?: string;
  preferredContact?: string;
  guestNotes?: string;
  roomTitle: string;
  city: string;
  checkInLabel: string;
  checkOutLabel: string;
  nights: number;
  guests: number;
  totalUsd: number;
  depositPercent: number;
  depositUsd: number;
  balanceDueUsd: number;
  paymentMethod: string;
}): Promise<{ guestMail: MailResult; adminMail: MailResult }> {
  const safeCode = escapeHtml(params.confirmationCode);
  const safeGuest = escapeHtml(params.guestName);
  const safeTitle = escapeHtml(params.roomTitle);
  const safeCity = escapeHtml(params.city);
  const safePhone = escapeHtml(params.guestPhone?.trim() || "Not provided");
  const safeLocation = escapeHtml(params.guestLocation?.trim() || "Not provided");
  const safePreferredContact = escapeHtml(
    params.preferredContact?.trim() || "Email / Live Chat"
  );
  const safeNotes = params.guestNotes?.trim()
    ? escapeHtml(params.guestNotes.trim())
    : "";

  const summaryLines = [
    `Reservation Hold Code: ${params.confirmationCode}`,
    `Property: ${params.roomTitle} (${params.city})`,
    `Dates: ${params.checkInLabel} -> ${params.checkOutLabel} (${params.nights} nights, ${params.guests} guests)`,
    `Total Trip Price: $${params.totalUsd.toLocaleString()} USD`,
    `Charged on Website Today: $0.00 (Free 24-Hour Date Hold)`,
    `${params.depositPercent}% Deposit (via Property Manager · ${params.paymentMethod}): $${params.depositUsd.toLocaleString()} USD`,
    `Balance Due at Check-in: $${params.balanceDueUsd.toLocaleString()} USD`,
    ...(params.guestPhone?.trim()
      ? [`Guest Phone / WhatsApp: ${params.guestPhone.trim()}`]
      : []),
    ...(params.guestLocation?.trim()
      ? [`Guest Home City / State: ${params.guestLocation.trim()}`]
      : []),
    ...(params.preferredContact?.trim()
      ? [`Preferred Contact Method: ${params.preferredContact.trim()}`]
      : []),
    ...(params.guestNotes?.trim()
      ? [`Guest Note / Arrival Info: ${params.guestNotes.trim()}`]
      : []),
  ];

  const guestMail = await sendMailSafe({
    to: params.guestEmail,
    subject: `24-Hour Reservation Hold (${params.confirmationCode}) — ${params.roomTitle}`,
    title: "24-Hour Reservation Hold Confirmed",
    preheader: `Your dates are held free for 24h (${params.confirmationCode}). Connect with your Property Manager to complete the ${params.depositPercent}% deposit.`,
    text: [
      `Hi ${params.guestName},`,
      "",
      "Your dates are now held free for 24 hours — nothing has been charged on the website.",
      "Next Step: Open Live Chat on the website or reply to your Property Manager to receive your verified payment instructions and finalize your stay.",
      "",
      ...summaryLines,
    ].join("\n"),
    bodyHtml: `
      <h1 style="margin:0 0 8px;font-size:21px;color:#222222;">24-Hour Reservation Hold Confirmed</h1>
      <p style="margin:0 0 18px;font-size:14.5px;line-height:22px;color:#484848;">
        Hi ${safeGuest}, your dates are now locked free for <strong>24 hours</strong> under hold reference <strong>${safeCode}</strong>. <strong>$0.00 has been charged on the website.</strong>
      </p>
      <div style="background:#F7F8FA;border:1px solid #E2E5EC;border-radius:12px;padding:16px;font-size:14px;line-height:24px;margin-bottom:18px;">
        <div><strong>Listing:</strong> ${safeTitle} (${safeCity})</div>
        <div><strong>Dates:</strong> ${escapeHtml(params.checkInLabel)} &rarr; ${escapeHtml(params.checkOutLabel)} (${params.nights} nights)</div>
        <div><strong>Guests:</strong> ${params.guests}</div>
        <div><strong>Total Stay:</strong> $${params.totalUsd.toLocaleString()} USD</div>
        <div><strong>Preferred Method:</strong> ${escapeHtml(params.paymentMethod)}</div>
        <div><strong>${params.depositPercent}% Deposit (via Property Manager):</strong> $${params.depositUsd.toLocaleString()} USD</div>
        <div><strong>Balance Due at Check-in:</strong> $${params.balanceDueUsd.toLocaleString()} USD</div>
      </div>
      <div style="background:#F2FBF4;border:1px solid #B7E4C7;border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:21px;color:#1B4332;">
        <strong>Next Step:</strong> Open <strong>Customer Support &rarr; Live Chat</strong> on <a href="${escapeHtml(getSiteUrl())}" style="color:#137333;font-weight:700;">${escapeHtml(getSiteUrl().replace(/^https?:\/\//, ""))}</a> and share reference <strong>${safeCode}</strong> so your Property Manager can send your verified ${escapeHtml(params.paymentMethod)} invoice and check-in guide.
      </div>
    `,
  });

  const adminEmail = getAdminEmail();
  const adminMail =
    !adminEmail || adminEmail.toLowerCase() === params.guestEmail.toLowerCase()
      ? guestMail
      : await sendMailSafe({
          to: adminEmail,
          replyTo: params.guestEmail,
          subject: `[24h Hold ${params.confirmationCode}] $${params.depositUsd} via ${params.paymentMethod} — ${params.roomTitle}`,
          title: `New 24-Hour Reservation Hold (${params.confirmationCode})`,
          preheader: `${params.guestName} held ${params.roomTitle} — ready for manual deposit invoice.`,
          text: [
            `Guest: ${params.guestName} (${params.guestEmail})`,
            `Action Needed: Contact guest via Live Chat or email with verified ${params.paymentMethod} instructions for $${params.depositUsd} USD.`,
            "",
            ...summaryLines,
          ].join("\n"),
          bodyHtml: `
            <h2 style="margin:0 0 12px;font-size:18px;">New 24h Reservation Hold (${safeCode})</h2>
            <p style="margin:4px 0;font-size:14px;"><strong>Guest:</strong> ${safeGuest} (${escapeHtml(params.guestEmail)})</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Phone / WhatsApp:</strong> ${safePhone}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Home City / State:</strong> ${safeLocation}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Preferred Contact:</strong> ${safePreferredContact}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Listing:</strong> ${safeTitle} (${safeCity})</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Dates:</strong> ${escapeHtml(params.checkInLabel)} &rarr; ${escapeHtml(params.checkOutLabel)}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Preferred Payment:</strong> ${escapeHtml(params.paymentMethod)}</p>
            <p style="margin:4px 0;font-size:14px;"><strong>${params.depositPercent}% Deposit to Collect:</strong> $${params.depositUsd.toLocaleString()} USD</p>
            <p style="margin:4px 0;font-size:14px;"><strong>Balance at Check-in:</strong> $${params.balanceDueUsd.toLocaleString()} USD</p>
            ${safeNotes ? `<div style="margin-top:10px;padding:12px;background:#F7F8FA;border:1px solid #E2E5EC;border-radius:10px;font-size:13.5px;"><strong>Guest Note:</strong> ${safeNotes}</div>` : ""}
          `,
        });

  return { guestMail, adminMail };
}

export async function sendSupportInquiryEmail(params: {
  referenceId: string;
  topic: string;
  name: string;
  email: string;
  message: string;
}): Promise<MailResult> {
  const adminEmail = getAdminEmail();
  if (!adminEmail) {
    return {
      sent: false,
      mode: "preview",
      error: "ADMIN_EMAIL not configured.",
    };
  }

  const guestContactLabel = isSafeReplyToEmail(params.email)
    ? params.email
    : "Live Chat Guest (not signed in)";

  return sendMailSafe({
    to: adminEmail,
    replyTo: isSafeReplyToEmail(params.email) ? params.email : undefined,
    subject: `[Support ${params.referenceId}] ${params.topic} — ${params.name}`,
    title: `Support Inquiry (${params.referenceId})`,
    preheader: `New message from ${params.name} regarding ${params.topic}.`,
    text: [
      `Reference: ${params.referenceId}`,
      `Topic: ${params.topic}`,
      `From: ${params.name} (${guestContactLabel})`,
      "",
      params.message || "(No message body provided)",
    ].join("\n"),
    bodyHtml: `
      <h2 style="margin:0 0 10px;font-size:18px;">Support Inquiry (${escapeHtml(params.referenceId)})</h2>
      <p style="margin:4px 0;font-size:14px;"><strong>Topic:</strong> ${escapeHtml(params.topic)}</p>
      <p style="margin:4px 0;font-size:14px;"><strong>From:</strong> ${escapeHtml(params.name)} (${escapeHtml(guestContactLabel)})</p>
      <div style="margin-top:12px;padding:14px;background:#F7F8FA;border:1px solid #E2E5EC;border-radius:10px;white-space:pre-wrap;font-size:14px;">${escapeHtml(params.message || "(No message)")}</div>
    `,
  });
}

export type LeadCaptureKind =
  | "abandoned_checkout"
  | "quote_callback"
  | "signup_started";

export async function sendLeadCaptureEmails(params: {
  referenceId: string;
  kind: LeadCaptureKind;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  guestLocation?: string;
  preferredContact?: string;
  notes?: string;
  roomId?: string;
  roomTitle?: string;
  city?: string;
  checkInLabel?: string;
  checkOutLabel?: string;
  nights?: number;
  guests?: number;
  totalUsd?: number;
  depositPercent?: number;
  depositUsd?: number;
  paymentMethod?: string;
  sourcePage?: string;
}): Promise<{ adminMail: MailResult; guestMail?: MailResult }> {
  const adminEmail = getAdminEmail();
  const siteUrl = getSiteUrl();
  const safeName = escapeHtml(params.guestName || "Guest");
  const safeEmail = escapeHtml(params.guestEmail || "Not provided");
  const safePhone = escapeHtml(params.guestPhone?.trim() || "Not provided");
  const safeLocation = escapeHtml(params.guestLocation?.trim() || "Not provided");
  const safePreferred = escapeHtml(
    params.preferredContact?.trim() || "Email / Phone"
  );
  const safeRoom = escapeHtml(params.roomTitle || "Not selected yet");
  const safeCity = params.city ? ` (${escapeHtml(params.city)})` : "";
  const safeMethod = escapeHtml(params.paymentMethod || "Not chosen yet");
  const safeNotes = params.notes?.trim() ? escapeHtml(params.notes.trim()) : "";
  const resumePath = params.roomId
    ? `/rooms/${encodeURIComponent(params.roomId)}`
    : params.sourcePage?.startsWith("/")
      ? params.sourcePage
      : "/";
  const resumeUrl = `${siteUrl}${resumePath}`;

  const kindMeta: Record<
    LeadCaptureKind,
    { tag: string; heading: string; actionHint: string }
  > = {
    abandoned_checkout: {
      tag: "Partial Booking",
      heading: `Partial Booking / Abandoned Checkout (${params.referenceId})`,
      actionHint:
        "Guest opened checkout and left before finishing. Follow up promptly via their preferred contact method to help complete their 24h hold.",
    },
    quote_callback: {
      tag: "Quote & Callback",
      heading: `Guest Requested Quote / Callback (${params.referenceId})`,
      actionHint:
        "Guest requested a written quote and follow-up from the Property Manager.",
    },
    signup_started: {
      tag: "Sign-Up Started",
      heading: `Guest Started Sign-Up (${params.referenceId})`,
      actionHint:
        "Guest requested a 6-digit verification code. If they do not finish creating their account, you can reach out to assist.",
    },
  };

  const meta = kindMeta[params.kind];
  const priceLine =
    typeof params.totalUsd === "number"
      ? `$${params.totalUsd.toLocaleString()} USD total (${params.depositPercent ?? 80}% deposit: $${(params.depositUsd ?? Math.round(params.totalUsd * 0.8)).toLocaleString()} USD)`
      : "N/A";
  const datesLine =
    params.checkInLabel && params.checkOutLabel
      ? `${params.checkInLabel} -> ${params.checkOutLabel} (${params.nights ?? 2} nights, ${params.guests ?? 1} guests)`
      : "Not selected";

  const adminMail: MailResult = !adminEmail
    ? { sent: false, mode: "preview", error: "ADMIN_EMAIL not configured." }
    : await sendMailSafe({
        to: adminEmail,
        replyTo: isSafeReplyToEmail(params.guestEmail)
          ? params.guestEmail
          : undefined,
        subject: `[${meta.tag} ${params.referenceId}] ${params.guestName || params.guestEmail}${params.roomTitle ? ` — ${params.roomTitle}` : ""}`,
        title: meta.heading,
        preheader: `${params.guestName || "A guest"} (${params.guestEmail || params.guestPhone || "contact"}) — ${meta.tag}.`,
        text: [
          meta.heading,
          meta.actionHint,
          "",
          `Guest Name: ${params.guestName || "Guest"}`,
          `Email: ${params.guestEmail || "Not provided"}`,
          `Phone / WhatsApp: ${params.guestPhone?.trim() || "Not provided"}`,
          `Home City / State: ${params.guestLocation?.trim() || "Not provided"}`,
          `Preferred Contact: ${params.preferredContact?.trim() || "Email / Phone"}`,
          `Property: ${params.roomTitle ? `${params.roomTitle}${params.city ? ` (${params.city})` : ""}` : "Not selected yet"}`,
          `Dates: ${datesLine}`,
          `Estimated Price: ${priceLine}`,
          `Selected Payment Method: ${params.paymentMethod || "Not chosen yet"}`,
          `Page Link: ${resumeUrl}`,
          ...(params.notes?.trim() ? ["", `Guest Note: ${params.notes.trim()}`] : []),
        ].join("\n"),
        bodyHtml: `
          <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#FFF0F3;color:#D70466;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:10px;">
            ${escapeHtml(meta.tag)} &middot; ${escapeHtml(params.referenceId)}
          </div>
          <h2 style="margin:0 0 8px;font-size:18px;color:#222222;">${escapeHtml(meta.heading)}</h2>
          <p style="margin:0 0 16px;font-size:13.5px;line-height:20px;color:#484848;">
            ${escapeHtml(meta.actionHint)}
          </p>
          <div style="background:#F7F8FA;border:1px solid #E2E5EC;border-radius:12px;padding:15px;font-size:14px;line-height:24px;margin-bottom:16px;">
            <div><strong>Name:</strong> ${safeName}</div>
            <div><strong>Email:</strong> ${safeEmail}</div>
            <div><strong>Phone / WhatsApp:</strong> ${safePhone}</div>
            <div><strong>Home City / State:</strong> ${safeLocation}</div>
            <div><strong>Preferred Contact:</strong> ${safePreferred}</div>
            <div><strong>Listing:</strong> ${safeRoom}${safeCity}</div>
            <div><strong>Dates:</strong> ${escapeHtml(datesLine)}</div>
            <div><strong>Price / Deposit:</strong> ${escapeHtml(priceLine)}</div>
            <div><strong>Payment Method:</strong> ${safeMethod}</div>
          </div>
          ${safeNotes ? `<div style="margin-bottom:16px;padding:12px 14px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;font-size:13.5px;color:#78350F;"><strong>Guest Note:</strong> ${safeNotes}</div>` : ""}
          <a href="${escapeHtml(resumeUrl)}" style="display:inline-block;padding:10px 18px;background-color:#222222;color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none;border-radius:10px;">
            View Listing Page
          </a>
        `,
      });

  let guestMail: MailResult | undefined;
  if (
    params.kind === "quote_callback" &&
    isSafeReplyToEmail(params.guestEmail) &&
    params.roomTitle
  ) {
    guestMail = await sendMailSafe({
      to: params.guestEmail,
      subject: `Your Stay Quote (${params.referenceId}) — ${params.roomTitle}`,
      title: "Your HavenUSA Stays Quote",
      preheader: `Saved quote for ${params.roomTitle} (${datesLine}) — resume anytime with a free 24-hour hold.`,
      text: [
        `Hi ${params.guestName || "there"},`,
        "",
        `Here is your saved trip quote from ${getBrandName()} (Ref: ${params.referenceId}):`,
        `Property: ${params.roomTitle}${params.city ? ` (${params.city})` : ""}`,
        `Dates: ${datesLine}`,
        `Estimated Price: ${priceLine}`,
        "",
        `Our Property Manager has received your request and will reach out via ${params.preferredContact?.trim() || "email or phone"} shortly.`,
        `Ready to lock these dates free for 24 hours? Resume here: ${resumeUrl}`,
      ].join("\n"),
      bodyHtml: `
        <h1 style="margin:0 0 8px;font-size:21px;color:#222222;">Your Saved Stay Quote</h1>
        <p style="margin:0 0 18px;font-size:14.5px;line-height:22px;color:#484848;">
          Hi ${safeName}, we saved your custom stay quote (Ref: <strong>${escapeHtml(params.referenceId)}</strong>). A verified Property Manager will follow up via <strong>${safePreferred}</strong> shortly.
        </p>
        <div style="background:#F7F8FA;border:1px solid #E2E5EC;border-radius:12px;padding:16px;font-size:14px;line-height:24px;margin-bottom:18px;">
          <div><strong>Property:</strong> ${safeRoom}${safeCity}</div>
          <div><strong>Dates:</strong> ${escapeHtml(datesLine)}</div>
          <div><strong>Total & Deposit:</strong> ${escapeHtml(priceLine)}</div>
        </div>
        <a href="${escapeHtml(resumeUrl)}" style="display:inline-block;padding:12px 22px;background-color:#E31C5F;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;border-radius:10px;">
          Resume & Hold Dates Free (24h)
        </a>
      `,
    });
  }

  return { adminMail, guestMail };
}

export async function sendPaymentLinkEmail(params: {
  confirmationCode: string;
  guestName: string;
  guestEmail: string;
  roomTitle: string;
  city: string;
  checkInLabel: string;
  checkOutLabel: string;
  depositPercent: number;
  depositUsd: number;
  balanceDueUsd: number;
  paymentMethod: string;
  paymentUrl?: string;
  customInstructions?: string;
}): Promise<MailResult> {
  const safeCode = escapeHtml(params.confirmationCode);
  const safeGuest = escapeHtml(params.guestName);
  const safeTitle = escapeHtml(params.roomTitle);
  const safeCity = escapeHtml(params.city);
  const safeMethod = escapeHtml(params.paymentMethod);
  const safeUrl = params.paymentUrl ? escapeHtml(params.paymentUrl) : "";
  const safeCustom = params.customInstructions?.trim()
    ? escapeHtml(params.customInstructions.trim())
    : "";

  return sendMailSafe({
    to: params.guestEmail,
    subject: `Complete Your ${params.depositPercent}% Deposit (${params.confirmationCode}) — ${params.roomTitle}`,
    title: "Complete Your Stay Deposit",
    preheader: `Official ${params.paymentMethod} payment instructions for reservation ${params.confirmationCode} ($${params.depositUsd.toLocaleString()} USD).`,
    text: [
      `Hi ${params.guestName},`,
      "",
      `Your Property Manager has prepared your official ${params.depositPercent}% deposit instructions for reservation ${params.confirmationCode}:`,
      `Property: ${params.roomTitle} (${params.city})`,
      `Dates: ${params.checkInLabel} -> ${params.checkOutLabel}`,
      `Deposit Due: $${params.depositUsd.toLocaleString()} USD`,
      `Remaining Balance at Check-in: $${params.balanceDueUsd.toLocaleString()} USD`,
      `Method: ${params.paymentMethod}`,
      ...(params.paymentUrl ? ["", `Secure Payment Link: ${params.paymentUrl}`] : []),
      ...(params.customInstructions?.trim()
        ? ["", `Payment Instructions:\n${params.customInstructions.trim()}`]
        : []),
      "",
      "Once your deposit clears, you will receive your official Paid Receipt & Check-In Guide.",
    ].join("\n"),
    bodyHtml: `
      <h1 style="margin:0 0 8px;font-size:21px;color:#222222;">Complete Your ${params.depositPercent}% Deposit</h1>
      <p style="margin:0 0 18px;font-size:14.5px;line-height:22px;color:#484848;">
        Hi ${safeGuest}, your Property Manager has issued your verified deposit payment instructions for reservation <strong>${safeCode}</strong>.
      </p>
      <div style="background:#F7F8FA;border:1px solid #E2E5EC;border-radius:12px;padding:16px;font-size:14px;line-height:24px;margin-bottom:18px;">
        <div><strong>Property:</strong> ${safeTitle} (${safeCity})</div>
        <div><strong>Dates:</strong> ${escapeHtml(params.checkInLabel)} &rarr; ${escapeHtml(params.checkOutLabel)}</div>
        <div><strong>Payment Method:</strong> ${safeMethod}</div>
        <div><strong>${params.depositPercent}% Deposit Due Now:</strong> <span style="color:#D70466;font-weight:700;">$${params.depositUsd.toLocaleString()} USD</span></div>
        <div><strong>Balance Due at Check-in:</strong> $${params.balanceDueUsd.toLocaleString()} USD</div>
      </div>
      ${
        safeUrl
          ? `<div style="margin-bottom:16px;"><a href="${safeUrl}" style="display:inline-block;padding:13px 24px;background-color:#E31C5F;color:#FFFFFF;font-size:14.5px;font-weight:700;text-decoration:none;border-radius:10px;">Pay $${params.depositUsd.toLocaleString()} USD Securely Now</a></div>`
          : ""
      }
      ${
        safeCustom
          ? `<div style="background:#F2FBF4;border:1px solid #B7E4C7;border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:21px;color:#1B4332;white-space:pre-wrap;">${safeCustom}</div>`
          : ""
      }
    `,
  });
}

export async function sendPaidReceiptEmail(params: {
  confirmationCode: string;
  guestName: string;
  guestEmail: string;
  roomTitle: string;
  city: string;
  checkInLabel: string;
  checkOutLabel: string;
  totalUsd: number;
  amountPaidUsd: number;
  balanceDueUsd: number;
  paymentMethod: string;
  checkInNote?: string;
}): Promise<MailResult> {
  const safeCode = escapeHtml(params.confirmationCode);
  const safeGuest = escapeHtml(params.guestName);
  const safeTitle = escapeHtml(params.roomTitle);
  const safeCity = escapeHtml(params.city);
  const safeNote = escapeHtml(
    params.checkInNote?.trim() ||
      "Self check-in begins at 3:00 PM local time. Your smart-lock keypad code & exact door instructions will be delivered 24 hours before arrival."
  );

  return sendMailSafe({
    to: params.guestEmail,
    subject: `PAID RECEIPT & Confirmed Stay (${params.confirmationCode}) — ${params.roomTitle}`,
    title: "Official Paid Receipt & Confirmed Stay",
    preheader: `Payment of $${params.amountPaidUsd.toLocaleString()} USD received for ${params.roomTitle} (${params.confirmationCode}).`,
    text: [
      `Hi ${params.guestName},`,
      "",
      `Thank you! Your payment of $${params.amountPaidUsd.toLocaleString()} USD has been verified and your stay is officially CONFIRMED.`,
      "",
      `Confirmation Code: ${params.confirmationCode}`,
      `Property: ${params.roomTitle} (${params.city})`,
      `Dates: ${params.checkInLabel} -> ${params.checkOutLabel}`,
      `Payment Method: ${params.paymentMethod}`,
      `Amount Paid: $${params.amountPaidUsd.toLocaleString()} USD`,
      `Remaining Balance at Check-in: $${params.balanceDueUsd.toLocaleString()} USD`,
      `Total Stay Price: $${params.totalUsd.toLocaleString()} USD`,
      "",
      `Check-In Information: ${params.checkInNote?.trim() || "Self check-in begins at 3:00 PM local time. Smart-lock code arrives 24 hours prior."}`,
    ].join("\n"),
    bodyHtml: `
      <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:#ECFDF5;color:#137333;font-size:11.5px;font-weight:700;margin-bottom:10px;">
        &#10003; PAYMENT VERIFIED &middot; OFFICIAL RECEIPT
      </div>
      <h1 style="margin:0 0 8px;font-size:21px;color:#222222;">Your Stay is Confirmed!</h1>
      <p style="margin:0 0 18px;font-size:14.5px;line-height:22px;color:#484848;">
        Hi ${safeGuest}, we have received your payment of <strong>$${params.amountPaidUsd.toLocaleString()} USD</strong> for confirmation code <strong>${safeCode}</strong>.
      </p>
      <div style="background:#F7F8FA;border:1px solid #E2E5EC;border-radius:12px;padding:16px;font-size:14px;line-height:24px;margin-bottom:18px;">
        <div><strong>Property:</strong> ${safeTitle} (${safeCity})</div>
        <div><strong>Dates:</strong> ${escapeHtml(params.checkInLabel)} &rarr; ${escapeHtml(params.checkOutLabel)}</div>
        <div><strong>Payment Method:</strong> ${escapeHtml(params.paymentMethod)}</div>
        <div><strong>Amount Paid Today:</strong> <span style="color:#137333;font-weight:700;">$${params.amountPaidUsd.toLocaleString()} USD</span></div>
        <div><strong>Remaining Balance at Check-in:</strong> $${params.balanceDueUsd.toLocaleString()} USD</div>
        <div><strong>Total Stay:</strong> $${params.totalUsd.toLocaleString()} USD</div>
      </div>
      <div style="background:#F2FBF4;border:1px solid #B7E4C7;border-radius:12px;padding:14px 16px;font-size:13.5px;line-height:21px;color:#1B4332;">
        <strong>Check-In Guide:</strong> ${safeNote}
      </div>
    `,
  });
}
