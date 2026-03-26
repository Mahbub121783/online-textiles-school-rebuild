import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authError,
    } = await anonClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const { action, ebook_id, token } = await req.json();

    // ---- Generate token ----
    if (action === "generate_token") {
      if (!ebook_id) {
        return new Response(JSON.stringify({ error: "ebook_id required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: purchase } = await adminClient
        .from("order_items")
        .select("id, orders!inner(user_id, status)")
        .eq("item_type", "ebook")
        .eq("item_id", ebook_id)
        .eq("orders.user_id", user.id)
        .eq("orders.status", "completed")
        .maybeSingle();

      if (!purchase) {
        return new Response(JSON.stringify({ error: "Not purchased" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const tokenBytes = new Uint8Array(32);
      crypto.getRandomValues(tokenBytes);
      const newToken = Array.from(tokenBytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      const { error: insertError } = await adminClient
        .from("ebook_access_tokens")
        .insert({
          ebook_id,
          user_id: user.id,
          token: newToken,
          expires_at: expiresAt,
        });

      if (insertError) {
        return new Response(
          JSON.stringify({ error: "Failed to generate token" }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      await adminClient
        .rpc("increment_ebook_download", { _ebook_id: ebook_id })
        .catch(() => {});

      return new Response(
        JSON.stringify({ token: newToken, expires_at: expiresAt }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ---- Stream file (DRM: proxy bytes, never expose URL) ----
    if (action === "stream_file") {
      if (!token || !ebook_id) {
        return new Response(
          JSON.stringify({ error: "token and ebook_id required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: tokenRow, error: tokenErr } = await adminClient
        .from("ebook_access_tokens")
        .select("*")
        .eq("token", token)
        .eq("ebook_id", ebook_id)
        .eq("user_id", user.id)
        .eq("used", false)
        .maybeSingle();

      if (tokenErr || !tokenRow) {
        return new Response(
          JSON.stringify({ error: "Invalid or expired token" }),
          {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      if (new Date(tokenRow.expires_at) < new Date()) {
        return new Response(JSON.stringify({ error: "Token expired" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Mark as used
      await adminClient
        .from("ebook_access_tokens")
        .update({ used: true })
        .eq("id", tokenRow.id);

      // Fetch file_url from ebooks (server-side only)
      const { data: ebook } = await adminClient
        .from("ebooks")
        .select("file_url, title")
        .eq("id", ebook_id)
        .single();

      if (!ebook?.file_url) {
        return new Response(
          JSON.stringify({ error: "File not available" }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Fetch the actual file from Cloudinary and proxy bytes
      const fileResponse = await fetch(ebook.file_url);
      if (!fileResponse.ok) {
        return new Response(
          JSON.stringify({ error: "Failed to fetch file" }),
          {
            status: 502,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const fileBytes = await fileResponse.arrayBuffer();

      return new Response(fileBytes, {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/pdf",
          "Content-Disposition": "inline",
          "Cache-Control": "no-store, no-cache, must-revalidate",
          "X-Content-Type-Options": "nosniff",
          "X-Ebook-Title": encodeURIComponent(ebook.title || "ebook"),
        },
      });
    }

    // ---- Legacy access_file (kept for backward compat) ----
    if (action === "access_file") {
      if (!token || !ebook_id) {
        return new Response(
          JSON.stringify({ error: "token and ebook_id required" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: tokenRow, error: tokenErr } = await adminClient
        .from("ebook_access_tokens")
        .select("*")
        .eq("token", token)
        .eq("ebook_id", ebook_id)
        .eq("user_id", user.id)
        .eq("used", false)
        .maybeSingle();

      if (tokenErr || !tokenRow) {
        return new Response(
          JSON.stringify({ error: "Invalid or expired token" }),
          {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      if (new Date(tokenRow.expires_at) < new Date()) {
        return new Response(JSON.stringify({ error: "Token expired" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await adminClient
        .from("ebook_access_tokens")
        .update({ used: true })
        .eq("id", tokenRow.id);

      const { data: ebook } = await adminClient
        .from("ebooks")
        .select("file_url, title")
        .eq("id", ebook_id)
        .single();

      if (!ebook?.file_url) {
        return new Response(
          JSON.stringify({ error: "File not available" }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      return new Response(
        JSON.stringify({ url: ebook.file_url, title: ebook.title }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
