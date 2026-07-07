import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = createAdminClient();

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.user_id;
      const subscriptionId = session.subscription as string | null;
      if (!userId || !subscriptionId) break;

      const subscription = await stripe.subscriptions.retrieve(subscriptionId);
      await upsertSubscription(supabase, userId, subscription);
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const userId = subscription.metadata?.user_id;
      if (!userId) break;

      await upsertSubscription(supabase, userId, subscription);
      break;
    }
  }

  return NextResponse.json({ received: true });
}

async function upsertSubscription(
  supabase: ReturnType<typeof createAdminClient>,
  userId: string,
  subscription: Stripe.Subscription
) {
  const item = subscription.items.data[0];
  await supabase.from("subscriptions").upsert(
    {
      user_id: userId,
      provider: "stripe",
      provider_customer_id: subscription.customer as string,
      provider_subscription_id: subscription.id,
      status: subscription.status === "active" ? "active" : mapStatus(subscription.status),
      plan: item?.price.id,
      current_period_end: item
        ? new Date(item.current_period_end * 1000).toISOString()
        : null,
    },
    { onConflict: "user_id,provider" }
  );
}

function mapStatus(stripeStatus: Stripe.Subscription.Status): string {
  if (stripeStatus === "canceled" || stripeStatus === "unpaid") return "canceled";
  if (stripeStatus === "past_due") return "past_due";
  if (stripeStatus === "active" || stripeStatus === "trialing") return "active";
  return "pending";
}
