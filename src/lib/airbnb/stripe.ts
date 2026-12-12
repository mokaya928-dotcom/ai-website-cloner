import crypto from "crypto";

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

function getStripeKey(): string {
  return process.env.STRIPE_SECRET_KEY?.trim() || "";
}

export interface StripeCheckoutResult {
  ok: boolean;
  sessionId?: string;
  url?: string;
  error?: string;
}

export async function createStripeCheckoutSession(params: {
  confirmationCode: string;
  roomTitle: string;
  city: string;
  checkInLabel: string;
  checkOutLabel: string;
  depositPercent: number;
  amountUsd: number;
  guestEmail: string;
  guestName: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<StripeCheckoutResult> {
  const secretKey = getStripeKey();
  if (!secretKey) {
    return {
      ok: false,
      error:
        "Stripe is not configured yet. Add STRIPE_SECRET_KEY in your Vercel environment variables to generate live Stripe Checkout links.",
    };
  }

  const unitAmountCents = Math.max(100, Math.round(params.amountUsd * 100));
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", params.successUrl);
  form.set("cancel_url", params.cancelUrl);
  if (params.guestEmail) {
    form.set("customer_email", params.guestEmail);
  }
  form.set("client_reference_id", params.confirmationCode);
  form.set("line_items[0][quantity]", "1");
  form.set("line_items[0][price_data][currency]", "usd");
  form.set("line_items[0][price_data][unit_amount]", String(unitAmountCents));
  form.set(
    "line_items[0][price_data][product_data][name]",
    `${params.depositPercent}% Stay Deposit — ${params.roomTitle.slice(0, 80)}`
  );
  form.set(
    "line_items[0][price_data][product_data][description]",
    `Ref ${params.confirmationCode} · ${params.city} · ${params.checkInLabel} to ${params.checkOutLabel}`
  );
  form.set("metadata[confirmationCode]", params.confirmationCode);
  form.set("metadata[guestName]", params.guestName.slice(0, 100));
  form.set("metadata[guestEmail]", params.guestEmail.slice(0, 120));
  form.set("metadata[depositPercent]", String(params.depositPercent));

  try {
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const data = (await res.json()) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };

    if (!res.ok || !data.url) {
      return {
        ok: false,
        error: data.error?.message || "Stripe Checkout session creation failed.",
      };
    }

    return {
      ok: true,
      sessionId: data.id,
      url: data.url,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Network error communicating with Stripe.",
    };
  }
}

export function verifyStripeWebhookSignature(
  rawBody: string,
  sigHeader: string | null
): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || !sigHeader) return false;

  const parts = sigHeader.split(",").reduce<Record<string, string[]>>((acc, item) => {
    const [k, v] = item.split("=");
    if (k && v) {
      const key = k.trim();
      acc[key] = acc[key] ? [...acc[key], v.trim()] : [v.trim()];
    }
    return acc;
  }, {});

  const timestamp = parts.t?.[0];
  const signatures = parts.v1 ?? [];
  if (!timestamp || signatures.length === 0) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    return (
      sigBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(sigBuf, expectedBuf)
    );
  });
}
