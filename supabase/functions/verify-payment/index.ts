// verify-payment
// Called by the website after the Paystack popup reports success.
// Confirms the transaction with Paystack using the secret key, then records it
// in public.donations with the service role. The browser never writes donations.

import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);

  let reference: unknown;
  try {
    ({ reference } = await req.json());
  } catch {
    return json({ ok: false, error: "Invalid JSON body" }, 400);
  }

  if (typeof reference !== "string" || !/^[A-Za-z0-9_.=-]{1,100}$/.test(reference)) {
    return json({ ok: false, error: "Invalid reference" }, 400);
  }

  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!secret) return json({ ok: false, error: "Payment verification is not configured" }, 500);

  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    { headers: { Authorization: `Bearer ${secret}` } },
  );
  const body = await res.json().catch(() => null);
  const tx = body?.data;

  if (!res.ok || !body?.status || !tx) {
    return json({ ok: false, error: body?.message ?? "Could not verify payment" }, 400);
  }

  if (tx.status !== "success") {
    return json({ ok: false, error: `Payment status is ${tx.status}` }, 400);
  }

  const amount = Number(tx.amount) / 100; // Paystack amounts are in pesewas
  const donation = {
    reference: tx.reference,
    donor_email: tx.customer?.email ?? null,
    amount,
    currency: tx.currency ?? "GHS",
    status: "success",
    paid_at: tx.paid_at ?? null,
  };

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const { error } = await supabase
    .from("donations")
    .upsert(donation, { onConflict: "reference", ignoreDuplicates: true });

  if (error) {
    console.error("Failed to record donation", error);
    return json({ ok: false, error: "Payment verified but could not be recorded" }, 500);
  }

  return json({ ok: true, amount, currency: donation.currency, reference: donation.reference });
});
