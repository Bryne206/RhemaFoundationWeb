// invite-staff
// Called from the admin dashboard. Checks the caller is an admin, sends a
// Supabase invite email to the new staff member, and creates their staff row.
// The invite link lands on /rhema-admin where they choose a password.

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

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "staff";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // 1. Caller must be an admin.
  const authHeader = req.headers.get("Authorization") ?? "";
  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: isAdmin, error: adminError } = await caller.rpc("is_admin");
  if (adminError || isAdmin !== true) {
    return json({ ok: false, error: "Only an admin can invite staff" }, 403);
  }

  // 2. Validate input.
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const fullName = String(body.full_name ?? "").trim();
  const roleTitle = String(body.role_title ?? "").trim();
  const redirectTo = String(body.redirect_to ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 320) {
    return json({ ok: false, error: "Enter a valid email address" }, 400);
  }
  if (!fullName || fullName.length > 120) {
    return json({ ok: false, error: "Enter the staff member's name" }, 400);
  }
  if (roleTitle.length > 120) {
    return json({ ok: false, error: "Role is too long" }, 400);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  // 3. Send the invite (creates the auth user).
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
    email,
    redirectTo.startsWith("https://") ? { redirectTo } : undefined,
  );
  if (inviteError || !invited?.user) {
    return json({ ok: false, error: inviteError?.message ?? "Could not send the invite" }, 400);
  }

  // 4. Create the staff row with a unique slug for their public page.
  const base = slugify(fullName);
  let slug = base;
  for (let i = 2; i < 50; i++) {
    const { data: taken } = await admin.from("staff").select("user_id").eq("slug", slug).maybeSingle();
    if (!taken) break;
    slug = `${base}-${i}`;
  }

  const { error: insertError } = await admin.from("staff").upsert({
    user_id: invited.user.id,
    slug,
    full_name: fullName,
    role_title: roleTitle,
    active: true,
  }, { onConflict: "user_id" });

  if (insertError) {
    console.error("Failed to create staff row", insertError);
    return json({ ok: false, error: "Invite sent but the staff profile could not be created" }, 500);
  }

  return json({ ok: true, user_id: invited.user.id, slug });
});
