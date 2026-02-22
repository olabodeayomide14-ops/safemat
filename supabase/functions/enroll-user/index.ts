import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Missing authorization");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify caller is authenticated and has proper role
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller } } = await callerClient.auth.getUser();
    if (!caller) throw new Error("Unauthorized");

    // Check caller role
    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: callerRoles } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id);

    const roles = (callerRoles || []).map((r: any) => r.role);
    const isHospitalAdmin = roles.includes("hospital_primary_admin") || roles.includes("hospital_secondary_admin");
    const isOperator = roles.includes("operator");

    if (!isHospitalAdmin && !isOperator) {
      throw new Error("Insufficient permissions");
    }

    const { email, password, fullName, role, hospitalId } = await req.json();

    if (!email || !password || !fullName || !role) {
      throw new Error("Missing required fields: email, password, fullName, role");
    }

    // Create user with admin API (doesn't affect caller's session)
    const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (createError) throw createError;
    if (!newUser.user) throw new Error("Failed to create user");

    const userId = newUser.user.id;

    // Assign role
    const { error: roleError } = await adminClient.from("user_roles").insert({
      user_id: userId,
      role,
    });
    if (roleError) throw roleError;

    // If enrolling a doctor (secondary admin), create hospital_admins record
    if (role === "hospital_secondary_admin" && hospitalId) {
      await adminClient.from("hospital_admins").insert({
        user_id: userId,
        hospital_id: hospitalId,
        admin_type: "secondary",
      });
    }

    // Profile is auto-created by trigger, but update the name
    await adminClient.from("profiles").update({ full_name: fullName }).eq("user_id", userId);

    return new Response(
      JSON.stringify({ success: true, userId, email }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("enroll-user error:", error);
    const safeMessages = ["Missing authorization", "Unauthorized", "Insufficient permissions", "Missing required fields: email, password, fullName, role"];
    const msg = safeMessages.includes(error?.message) ? error.message : "An error occurred. Please try again.";
    return new Response(
      JSON.stringify({ error: msg }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
