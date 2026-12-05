import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorsHeaders } from "../_shared/cors.ts";

interface NotificationPayload {
  property_id?: string;
  type?: string;
  category?: string;
  priority?: string;
  title: string;
  message?: string;
  link?: string;
  target_roles?: string[];
  action_type?: string;
  action_entity_id?: string;
  expires_at?: string;
}

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req.headers.get('origin'));

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate auth - either service role or authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use service role client for insertion (bypasses RLS)
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Verify caller is authenticated
    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const isService = token === serviceKey;
    let callerId: string | null = null;
    if (!isService) {
      const { data: claimsData, error: claimsError } =
        await supabaseAuth.auth.getClaims(token);
      callerId = (claimsData?.claims?.sub as string) || null;
      if (claimsError || !callerId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const payload: NotificationPayload = await req.json();

    if (!isService) {
      // User callers may only create alerts for a property in their own active company
      const forbidden = () => new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
      if (!payload.property_id || typeof payload.property_id !== "string") return forbidden();
      const { data: prop } = await supabaseAdmin.from("properties")
        .select("organization_id").eq("id", payload.property_id).maybeSingle();
      if (!prop) return forbidden();
      const { data: member } = await supabaseAdmin.from("organization_members")
        .select("role, organizations!inner(status)")
        .eq("user_id", callerId).eq("org_id", prop.organization_id).eq("status", "active")
        .in("role", ["admin", "manager", "front_desk"]).maybeSingle();
      // deno-lint-ignore no-explicit-any
      if (!member || (member as any).organizations?.status !== "active") return forbidden();
      if (typeof payload.title !== "string" || payload.title.length > 200) return forbidden();
      if (payload.message && String(payload.message).length > 1000) return forbidden();
      if (payload.link && !/^\/[A-Za-z0-9/_?=&-]*$/.test(payload.link)) payload.link = undefined;
    }

    if (!payload.title) {
      return new Response(
        JSON.stringify({ error: "title is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { data, error } = await supabaseAdmin.from("notifications").insert({
      property_id: payload.property_id || null,
      type: payload.type || payload.category || "general",
      category: payload.category || payload.type || "general",
      priority: payload.priority || "medium",
      title: payload.title,
      message: payload.message || null,
      link: payload.link || null,
      target_roles: payload.target_roles || null,
      action_type: payload.action_type || null,
      action_entity_id: payload.action_entity_id || null,
      expires_at: payload.expires_at || null,
      is_read: false,
    }).select().single();

    if (error) {
      console.error("Error creating notification:", error);
      return new Response(JSON.stringify({ error: "Failed to create notification" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, notification: data }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Unexpected error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
