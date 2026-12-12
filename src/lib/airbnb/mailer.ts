import nodemailer from "nodemailer";

export const DEFAULT_ADMIN_EMAIL = "marrenrobare928@gmail.com";

export interface MailResult {
  sent: boolean;
  mode: "smtp" | "preview";
  from: string;
  error?: string;
}

export function getSenderEmail(): string {
  return process.env.SMTP_USER?.trim() || DEFAULT_ADMIN_EMAIL;
}

export function getAdminEmail(): string {
  return process.env.ADMIN_EMAIL?.trim() || getSenderEmail();
}

function getSmtpPassword(): string {
  return (process.env.SMTP_PASS || "").replace(/\s+/g, "").trim();
}

export function isSmtpConfigured(): boolean {
  return Boolean(getSenderEmail() && getSmtpPassword());
}

function createTransporter() {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || "465");
  const user = getSenderEmail();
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

async function sendMailSafe(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}): Promise<MailResult> {
  const fromEmail = getSenderEmail();
  const fromName = process.env.SMTP_FROM_NAME?.trim() || "Airbnb USA Stays";

  if (!isSmtpConfigured()) {
    return {
      sent: false,
      mode: "preview",
      from: fromEmail,
      error: "SMTP_PASS is not configured yet.",
    };
  }

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`,
      to: options.to,
      replyTo: options.replyTo || fromEmail,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    return {
      sent: true,
      mode: "smtp",
      from: fromEmail,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send email via Gmail SMTP";
    console.error("[mailer] Gmail SMTP send failed:", message);
    return {
      sent: false,
      mode: "preview",
      from: fromEmail,
      error: message,
    };
  }
}

export async function sendVerificationCodeEmail(params: {
  toEmail: string;
  name?: string;
  code: string;
}): Promise<MailResult> {
  const displayName = params.name?.trim() || "Traveler";
  const safeName = escapeHtml(displayName);
  const safeCode = escapeHtml(params.code);

  const subject = `${params.code} is your Airbnb USA Stays verification code`;
  const text = [
    `Hi ${displayName},`,
    "",
    `Your 6-digit verification code to create your Airbnb USA Stays account is: ${params.code}`,
    "",
    "This code expires in 10 minutes. If you did not request this, you can safely ignore this email.",
    "",
    `Support: ${getAdminEmail()}`,
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px; color: #222222; border: 1px solid #ebebeb; border-radius: 16px;">
      <div style="font-size: 20px; font-weight: 700; color: #FF385C; margin-bottom: 14px;">Airbnb USA Stays</div>
      <h2 style="margin: 0 0 10px; font-size: 20px;">Verify your email address</h2>
      <p style="margin: 0 0 18px; color: #555555; font-size: 14px; line-height: 1.5;">
        Hi ${safeName}, enter the 6-digit code below to finish creating your account and unlock 80% deposit fast booking.
      </p>
      <div style="background: #F7F7F7; border: 1px solid #DDDDDD; border-radius: 12px; padding: 18px; text-align: center; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #222222; margin-bottom: 18px;">
        ${safeCode}
      </div>
      <p style="margin: 0; color: #717171; font-size: 12.5px; line-height: 1.5;">
        This code expires in 10 minutes. Need help? Reply directly to ${escapeHtml(getAdminEmail())}.
      </p>
    </div>
  `;

  return sendMailSafe({
    to: params.toEmail,
    subject,
    text,
    html,
  });
}

export async function sendAccountCreatedEmails(params: {
  name: string;
  email: string;
  phone?: string;
}): Promise<{ guestMail: MailResult; adminMail: MailResult }> {
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.email);
  const safePhone = escapeHtml(params.phone || "Not provided");

  const guestMail = await sendMailSafe({
    to: params.email,
    subject: "Welcome to Airbnb USA Stays — Your account is ready",
    text: [
      `Hi ${params.name},`,
      "",
      "Your Airbnb USA Stays account has been verified and created.",
      "You can now save wishlists, reserve stays across 28 US cities with our 80% deposit fast-booking checkout, and view your receipts anytime under Trips.",
      "",
      `Questions? Reply to ${getAdminEmail()}.`,
    ].join("\n"),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 28px; color: #222222; border: 1px solid #ebebeb; border-radius: 16px;">
        <div style="font-size: 20px; font-weight: 700; color: #FF385C; margin-bottom: 14px;">Airbnb USA Stays</div>
        <h2 style="margin: 0 0 10px; font-size: 20px;">Welcome, ${safeName}!</h2>
        <p style="margin: 0 0 14px; color: #555555; font-size: 14px; line-height: 1.6;">
          Your account (<strong>${safeEmail}</strong>) is verified and ready. You can now reserve verified US homes with 80% deposit checkout, save wishlists, and track trips.
        </p>
        <p style="margin: 0; color: #717171; font-size: 12.5px;">
          Customer Support: ${escapeHtml(getAdminEmail())}
        </p>
      </div>
    `,
  });

  const adminEmail = getAdminEmail();
  const adminMail =
    adminEmail.toLowerCase() === params.email.toLowerCase()
      ? guestMail
      : await sendMailSafe({
          to: adminEmail,
          replyTo: params.email,
          subject: `[New Account] ${params.name} (${params.email})`,
          text: [
            "A new guest created an account on Airbnb USA:",
            `Name: ${params.name}`,
            `Email: ${params.email}`,
            `Phone: ${params.phone || "Not provided"}`,
            `Created At: ${new Date().toISOString()}`,
          ].join("\n"),
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; padding: 20px; border: 1px solid #ebebeb; border-radius: 12px;">
              <h3 style="margin: 0 0 12px; color: #222222;">New Account Created</h3>
              <p style="margin: 4px 0;"><strong>Name:</strong> ${safeName}</p>
              <p style="margin: 4px 0;"><strong>Email:</strong> ${safeEmail}</p>
              <p style="margin: 4px 0;"><strong>Phone:</strong> ${safePhone}</p>
            </div>
          `,
        });

  return { guestMail, adminMail };
}

export async function sendBookingConfirmationEmails(params: {
  confirmationCode: string;
  guestName: string;
  guestEmail: string;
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

  const summaryLines = [
    `Confirmation Code: ${params.confirmationCode}`,
    `Property: ${params.roomTitle} (${params.city})`,
    `Dates: ${params.checkInLabel} -> ${params.checkOutLabel} (${params.nights} nights, ${params.guests} guests)`,
    `Total Trip Price: $${params.totalUsd.toLocaleString()} USD`,
    `Paid Now (${params.depositPercent}%): $${params.depositUsd.toLocaleString()} USD via ${params.paymentMethod}`,
    `Balance Due at Check-in: $${params.balanceDueUsd.toLocaleString()} USD`,
  ];

  const guestMail = await sendMailSafe({
    to: params.guestEmail,
    subject: `Booking Confirmed (${params.confirmationCode}) — ${params.roomTitle}`,
    text: [`Hi ${params.guestName},`, "", "Your reservation is confirmed!", "", ...summaryLines].join("\n"),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 28px; color: #222222; border: 1px solid #ebebeb; border-radius: 16px;">
        <div style="font-size: 20px; font-weight: 700; color: #FF385C; margin-bottom: 12px;">Airbnb USA Stays</div>
        <h2 style="margin: 0 0 8px;">Reservation Confirmed</h2>
        <p style="margin: 0 0 16px; color: #555555;">Hi ${safeGuest}, your booking reference is <strong>${safeCode}</strong>.</p>
        <div style="background: #F7F7F7; border-radius: 12px; padding: 16px; font-size: 14px; line-height: 1.7;">
          <div><strong>Listing:</strong> ${safeTitle} (${safeCity})</div>
          <div><strong>Dates:</strong> ${escapeHtml(params.checkInLabel)} &rarr; ${escapeHtml(params.checkOutLabel)} (${params.nights} nights)</div>
          <div><strong>Guests:</strong> ${params.guests}</div>
          <div><strong>Total:</strong> $${params.totalUsd.toLocaleString()} USD</div>
          <div><strong>Deposit Paid (${params.depositPercent}%):</strong> $${params.depositUsd.toLocaleString()} USD</div>
          <div><strong>Balance Due at Check-in:</strong> $${params.balanceDueUsd.toLocaleString()} USD</div>
        </div>
      </div>
    `,
  });

  const adminEmail = getAdminEmail();
  const adminMail =
    adminEmail.toLowerCase() === params.guestEmail.toLowerCase()
      ? guestMail
      : await sendMailSafe({
          to: adminEmail,
          replyTo: params.guestEmail,
          subject: `[New Booking ${params.confirmationCode}] $${params.depositUsd} deposit — ${params.roomTitle}`,
          text: [
            `Guest: ${params.guestName} (${params.guestEmail})`,
            "",
            ...summaryLines,
          ].join("\n"),
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; padding: 20px; border: 1px solid #ebebeb; border-radius: 12px;">
              <h3 style="margin: 0 0 12px;">New Reservation (${safeCode})</h3>
              <p style="margin: 4px 0;"><strong>Guest:</strong> ${safeGuest} (${escapeHtml(params.guestEmail)})</p>
              <p style="margin: 4px 0;"><strong>Listing:</strong> ${safeTitle} (${safeCity})</p>
              <p style="margin: 4px 0;"><strong>Dates:</strong> ${escapeHtml(params.checkInLabel)} &rarr; ${escapeHtml(params.checkOutLabel)}</p>
              <p style="margin: 4px 0;"><strong>Deposit Paid (${params.depositPercent}%):</strong> $${params.depositUsd.toLocaleString()} USD</p>
              <p style="margin: 4px 0;"><strong>Balance Due:</strong> $${params.balanceDueUsd.toLocaleString()} USD</p>
            </div>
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
  return sendMailSafe({
    to: getAdminEmail(),
    replyTo: params.email,
    subject: `[Support ${params.referenceId}] ${params.topic} — ${params.name}`,
    text: [
      `Reference: ${params.referenceId}`,
      `Topic: ${params.topic}`,
      `From: ${params.name} <${params.email}>`,
      "",
      params.message || "(No message body provided)",
    ].join("\n"),
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 540px; padding: 20px; border: 1px solid #ebebeb; border-radius: 12px;">
        <h3 style="margin: 0 0 10px;">Support Inquiry (${escapeHtml(params.referenceId)})</h3>
        <p style="margin: 4px 0;"><strong>Topic:</strong> ${escapeHtml(params.topic)}</p>
        <p style="margin: 4px 0;"><strong>From:</strong> ${escapeHtml(params.name)} (${escapeHtml(params.email)})</p>
        <div style="margin-top: 12px; padding: 12px; background: #F7F7F7; border-radius: 8px; white-space: pre-wrap;">${escapeHtml(params.message || "(No message)")}</div>
      </div>
    `,
  });
}
