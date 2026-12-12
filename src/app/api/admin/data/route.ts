import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest, isCustomAdminPasswordSet } from "@/lib/airbnb/adminAuth";
import {
  addCustomListing,
  getDatabaseMode,
  readDb,
  updateBookingRecord,
  updateBusinessSettings,
  updateLeadStatus,
  upsertListingOverride,
  type BookingStatus,
  type BusinessSettings,
  type LeadStatus,
} from "@/lib/airbnb/db";
import { getListingSections } from "@/lib/airbnb/listings";
import {
  isEmailDeliveryConfigured,
  isResendConfigured,
  isSmtpConfigured,
  sendPaidReceiptEmail,
  sendPaymentLinkEmail,
} from "@/lib/airbnb/mailer";
import { isStripeConfigured } from "@/lib/airbnb/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await readDb();
  const catalog = getListingSections()
    .flatMap((section) => section.listings)
    .map((item) => {
    const ov = db.listingOverrides[item.id];
    return {
      id: item.id,
      title: ov?.title || item.headline || item.title,
      city: ov?.city || item.city || "USA",
      state: ov?.state || item.state || "",
      priceUsd: ov?.priceUsd ?? item.priceUsd ?? Math.round(item.priceKes / 129),
      image: ov?.image || item.image,
      active: ov?.active !== false,
      isCustom: false,
      hasOverride: Boolean(ov),
    };
  });

  const customItems = db.customListings.map((c) => ({
    id: c.id,
    title: c.title,
    city: c.city,
    state: c.state,
    priceUsd: c.priceUsd,
    image: c.image,
    active: c.active,
    isCustom: true,
    hasOverride: true,
  }));

  const pendingDepositUsd = db.bookings
    .filter((b) => b.status === "held")
    .reduce((sum, b) => sum + b.depositUsd, 0);

  const collectedRevenueUsd = db.bookings
    .filter((b) => b.status === "deposit_paid" || b.status === "paid_in_full")
    .reduce(
      (sum, b) => sum + (b.status === "paid_in_full" ? b.totalUsd : b.depositUsd),
      0
    );

  return NextResponse.json({
    bookings: db.bookings,
    leads: db.leads,
    listings: [...customItems, ...catalog.slice(0, 60)],
    totalCatalogCount: catalog.length + customItems.length,
    settings: db.settings,
    stats: {
      totalBookings: db.bookings.length,
      activeHolds: db.bookings.filter((b) => b.status === "held").length,
      confirmedPaid: db.bookings.filter(
        (b) => b.status === "deposit_paid" || b.status === "paid_in_full"
      ).length,
      pendingDepositUsd,
      collectedRevenueUsd,
      totalLeads: db.leads.length,
      newLeads: db.leads.filter((l) => l.status === "new").length,
    },
    health: {
      databaseMode: getDatabaseMode(),
      stripeConfigured: isStripeConfigured(),
      emailConfigured: isEmailDeliveryConfigured(),
      emailProvider: isResendConfigured()
        ? "Resend API"
        : isSmtpConfigured()
          ? "SMTP"
          : "Not Configured",
      customAdminPassword: isCustomAdminPasswordSet(),
    },
  });
}

type AdminAction =
  | {
      action: "update_booking_status";
      confirmationCode: string;
      status: BookingStatus;
      sendReceipt?: boolean;
      checkInNote?: string;
    }
  | {
      action: "send_payment_instructions";
      confirmationCode: string;
      paymentUrl?: string;
      customInstructions?: string;
    }
  | {
      action: "update_lead_status";
      leadId: string;
      status: LeadStatus;
    }
  | {
      action: "update_listing";
      id: string;
      title?: string;
      city?: string;
      state?: string;
      priceUsd?: number;
      image?: string;
      active?: boolean;
    }
  | {
      action: "add_custom_listing";
      title: string;
      city: string;
      state: string;
      priceUsd: number;
      image?: string;
      hostName?: string;
      guests?: number;
      bedrooms?: number;
      beds?: number;
      baths?: number;
      description?: string;
    }
  | {
      action: "update_settings";
      settings: Partial<BusinessSettings>;
    };

export async function PATCH(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: AdminAction;
  try {
    body = (await request.json()) as AdminAction;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  if (body.action === "update_booking_status") {
    const statusLabelMap: Record<BookingStatus, string> = {
      held: "Dates Held 24h · Pending Manager Deposit",
      deposit_paid: "Confirmed · Deposit Paid",
      paid_in_full: "Confirmed · Paid in Full",
      cancelled: "Cancelled · Dates Released",
    };

    const updated = await updateBookingRecord(body.confirmationCode, {
      status: body.status,
      statusLabel: statusLabelMap[body.status],
      ...(body.status === "deposit_paid" || body.status === "paid_in_full"
        ? { paidAt: new Date().toISOString() }
        : {}),
    });
    if (!updated) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    let emailSent = false;
    if (
      body.sendReceipt &&
      (body.status === "deposit_paid" || body.status === "paid_in_full") &&
      updated.guestEmail
    ) {
      const amountPaidUsd =
        body.status === "paid_in_full" ? updated.totalUsd : updated.depositUsd;
      const balanceDueUsd =
        body.status === "paid_in_full" ? 0 : updated.balanceDueUsd;
      const mail = await sendPaidReceiptEmail({
        confirmationCode: updated.confirmationCode,
        guestName: updated.guestName,
        guestEmail: updated.guestEmail,
        roomTitle: updated.roomTitle,
        city: updated.city,
        checkInLabel: updated.checkInLabel,
        checkOutLabel: updated.checkOutLabel,
        totalUsd: updated.totalUsd,
        amountPaidUsd,
        balanceDueUsd,
        paymentMethod: updated.paymentMethod,
        checkInNote: body.checkInNote,
      });
      emailSent = mail.sent;
    }

    return NextResponse.json({ ok: true, booking: updated, emailSent });
  }

  if (body.action === "send_payment_instructions") {
    const db = await readDb();
    const booking = db.bookings.find(
      (b) => b.confirmationCode === body.confirmationCode
    );
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    const defaultLines = [
      db.settings.zelleHandle
        ? `Zelle: ${db.settings.zelleHandle}`
        : undefined,
      db.settings.paypalBusinessEmail
        ? `PayPal Business: ${db.settings.paypalBusinessEmail}`
        : undefined,
      db.settings.cashAppTag
        ? `Cash App: ${db.settings.cashAppTag}`
        : undefined,
      db.settings.bankWireNote || undefined,
    ]
      .filter(Boolean)
      .join("\n");

    const customInstructions =
      body.customInstructions?.trim() || defaultLines || undefined;

    if (body.paymentUrl?.trim()) {
      await updateBookingRecord(booking.confirmationCode, {
        stripePaymentUrl: body.paymentUrl.trim(),
      });
    }

    const mail = await sendPaymentLinkEmail({
      confirmationCode: booking.confirmationCode,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      roomTitle: booking.roomTitle,
      city: booking.city,
      checkInLabel: booking.checkInLabel,
      checkOutLabel: booking.checkOutLabel,
      depositPercent: booking.depositPercent,
      depositUsd: booking.depositUsd,
      balanceDueUsd: booking.balanceDueUsd,
      paymentMethod: booking.paymentMethod,
      paymentUrl: body.paymentUrl?.trim() || booking.stripePaymentUrl,
      customInstructions,
    });

    return NextResponse.json({
      ok: true,
      emailSent: mail.sent,
      error: mail.error,
    });
  }

  if (body.action === "update_lead_status") {
    const updated = await updateLeadStatus(body.leadId, body.status);
    if (!updated) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, lead: updated });
  }

  if (body.action === "update_listing") {
    const override = await upsertListingOverride({
      id: body.id,
      title: body.title?.trim() || undefined,
      city: body.city?.trim() || undefined,
      state: body.state?.trim() || undefined,
      priceUsd:
        typeof body.priceUsd === "number" && body.priceUsd > 0
          ? Math.round(body.priceUsd)
          : undefined,
      image: body.image?.trim() || undefined,
      active: typeof body.active === "boolean" ? body.active : undefined,
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, override });
  }

  if (body.action === "add_custom_listing") {
    if (!body.title?.trim() || !body.city?.trim()) {
      return NextResponse.json(
        { error: "Title and city are required." },
        { status: 400 }
      );
    }
    const id = `real-${Date.now().toString(36)}`;
    const created = await addCustomListing({
      id,
      title: body.title.trim(),
      city: body.city.trim(),
      state: (body.state || "USA").trim(),
      priceUsd: Math.max(25, Math.round(body.priceUsd || 180)),
      image:
        body.image?.trim() || "/sites/airbnb/listings/us-0-0.webp",
      hostName: body.hostName?.trim() || "HavenUSA Property Manager",
      guests: Math.max(1, Math.round(body.guests || 4)),
      bedrooms: Math.max(1, Math.round(body.bedrooms || 2)),
      beds: Math.max(1, Math.round(body.beds || 2)),
      baths: Math.max(1, Math.round(body.baths || 2)),
      description:
        body.description?.trim() ||
        "Verified HavenUSA Stays residence with self check-in, high-speed Wi-Fi, and 24/7 Property Manager support.",
      active: true,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, listing: created }, { status: 201 });
  }

  if (body.action === "update_settings") {
    const settings = await updateBusinessSettings(body.settings);
    return NextResponse.json({ ok: true, settings });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
