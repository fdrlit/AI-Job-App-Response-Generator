import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const CRYPTO_PASS_PRICE_USD = 5;

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Войди, чтобы оплатить" }, { status: 401 });
  }

  const orderId = randomUUID();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  try {
    const res = await fetch("https://api.nowpayments.io/v1/invoice", {
      method: "POST",
      headers: {
        "x-api-key": process.env.NOWPAYMENTS_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        price_amount: CRYPTO_PASS_PRICE_USD,
        price_currency: "usd",
        order_id: orderId,
        order_description: "JobLetter AI — 30 дней безлимита",
        ipn_callback_url: `${siteUrl}/api/webhooks/nowpayments`,
        success_url: `${siteUrl}/?checkout=success`,
        cancel_url: `${siteUrl}/?checkout=cancelled`,
      }),
    });

    if (!res.ok) {
      console.error("NOWPayments invoice failed:", await res.text());
      return NextResponse.json({ error: "Не удалось создать инвойс" }, { status: 502 });
    }

    const invoice = await res.json();

    const admin = createAdminClient();
    await admin.from("payments").insert({
      user_id: user.id,
      provider: "nowpayments",
      provider_payment_id: orderId,
      amount: CRYPTO_PASS_PRICE_USD,
      currency: "usd",
      status: "pending",
    });

    return NextResponse.json({ url: invoice.invoice_url });
  } catch (err) {
    console.error("NOWPayments checkout failed:", err);
    return NextResponse.json({ error: "Не удалось создать инвойс" }, { status: 502 });
  }
}
