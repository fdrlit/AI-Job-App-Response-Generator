import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const SUCCESS_STATUSES = new Set(["finished", "confirmed"]);
const PASS_DURATION_DAYS = 30;

// NOWPayments signs the JSON body with keys sorted alphabetically (recursively).
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = sortKeys((value as Record<string, unknown>)[key]);
        return acc;
      }, {});
  }
  return value;
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-nowpayments-sig");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let payload: {
    order_id: string;
    payment_status: string;
    price_amount?: number;
    price_currency?: string;
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const sortedBody = JSON.stringify(sortKeys(payload));
  const expectedSignature = createHmac(
    "sha512",
    process.env.NOWPAYMENTS_IPN_SECRET!
  )
    .update(sortedBody)
    .digest("hex");

  const signatureValid =
    signature.length === expectedSignature.length &&
    timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));

  if (!signatureValid) {
    console.error("NOWPayments IPN signature mismatch");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = createAdminClient();

  await admin
    .from("payments")
    .update({ status: payload.payment_status })
    .eq("provider_payment_id", payload.order_id);

  if (SUCCESS_STATUSES.has(payload.payment_status)) {
    const { data: payment } = await admin
      .from("payments")
      .select("user_id")
      .eq("provider_payment_id", payload.order_id)
      .maybeSingle();

    if (payment?.user_id) {
      const periodEnd = new Date(
        Date.now() + PASS_DURATION_DAYS * 24 * 60 * 60 * 1000
      ).toISOString();

      await admin.from("subscriptions").upsert(
        {
          user_id: payment.user_id,
          provider: "nowpayments",
          provider_subscription_id: payload.order_id,
          status: "active",
          plan: "crypto_30d",
          current_period_end: periodEnd,
        },
        { onConflict: "user_id,provider" }
      );
    }
  }

  return NextResponse.json({ received: true });
}
