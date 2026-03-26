import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ── Helpers ──────────────────────────────────────────────────────────

async function sha1(message: string): Promise<string> {
  const data = new TextEncoder().encode(message);
  const hash = await crypto.subtle.digest("SHA-1", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function buildStringToSign(
  params: Record<string, string>,
  apiSecret: string
): string {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return sorted + apiSecret;
}

// ── Category routing maps ────────────────────────────────────────────

const EXT_TO_CATEGORY: Record<string, string> = {};
["svg", "webp", "jpg", "jpeg", "png", "gif", "tiff"].forEach(
  (e) => (EXT_TO_CATEGORY[e] = "images")
);
["pdf", "pptx", "ppt", "doc", "docx", "docs", "ai"].forEach(
  (e) => (EXT_TO_CATEGORY[e] = "documents")
);
["mp4", "avi", "mov", "mkv", "webm", "flv", "wmv", "m4v", "3gp"].forEach(
  (e) => (EXT_TO_CATEGORY[e] = "video")
);

const CATEGORY_ENDPOINT: Record<string, string> = {
  images: "image/upload",
  documents: "raw/upload",
  video: "video/upload",
};

function detectCategory(fileName: string): string {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  return EXT_TO_CATEGORY[ext] || "images";
}

// ── Main handler ─────────────────────────────────────────────────────

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth check
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);
    const body = await req.json();
    const { action, account_id, file_base64, file_name, file_type } = body;

    // ── TEST ───────────────────────────────────────────────────────
    if (action === "test") {
      if (!account_id) throw new Error("account_id required");

      const { data: account, error: fetchErr } = await adminClient
        .from("cloudinary_accounts")
        .select("*")
        .eq("id", account_id)
        .single();
      if (fetchErr || !account) throw new Error("Account not found");

      const timestamp = Math.round(Date.now() / 1000).toString();
      const params: Record<string, string> = {
        folder: "_lovable_test",
        timestamp,
      };
      const sig = await sha1(buildStringToSign(params, account.api_secret));

      // Tiny 1x1 transparent PNG
      const pngBytes = Uint8Array.from([
        137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0,
        0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73,
        68, 65, 84, 120, 156, 99, 248, 255, 255, 63, 0, 5, 254, 2, 254, 167,
        53, 129, 132, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
      ]);
      const blob = new Blob([pngBytes], { type: "image/png" });

      const fd = new FormData();
      fd.append("file", blob, "test.png");
      fd.append("api_key", account.api_key);
      fd.append("timestamp", timestamp);
      fd.append("signature", sig);
      fd.append("folder", "_lovable_test");

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${account.cloud_name}/image/upload`,
        { method: "POST", body: fd }
      );
      const result = await res.json();

      if (!res.ok) {
        await adminClient
          .from("cloudinary_accounts")
          .update({ status: "error" })
          .eq("id", account_id);
        return new Response(
          JSON.stringify({
            success: false,
            error: result?.error?.message || "Upload test failed",
          }),
          {
            status: 200,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Clean up test asset
      try {
        const deleteTimestamp = Math.round(Date.now() / 1000).toString();
        const deleteParams: Record<string, string> = {
          public_id: result.public_id,
          timestamp: deleteTimestamp,
        };
        const deleteSig = await sha1(
          buildStringToSign(deleteParams, account.api_secret)
        );
        const deleteFd = new FormData();
        deleteFd.append("public_id", result.public_id);
        deleteFd.append("api_key", account.api_key);
        deleteFd.append("timestamp", deleteTimestamp);
        deleteFd.append("signature", deleteSig);
        await fetch(
          `https://api.cloudinary.com/v1_1/${account.cloud_name}/image/destroy`,
          { method: "POST", body: deleteFd }
        );
      } catch {
        // non-critical
      }

      await adminClient
        .from("cloudinary_accounts")
        .update({ status: "active" })
        .eq("id", account_id);

      return new Response(
        JSON.stringify({ success: true, message: "Connection verified" }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // ── UPLOAD (with category routing) ──────────────────────────────
    if (action === "upload") {
      if (!file_base64 || !file_name)
        throw new Error("file_base64 and file_name required");

      const category = detectCategory(file_name);
      const endpoint = CATEGORY_ENDPOINT[category] || "image/upload";

      // Get accounts matching the file category first, then fall back to any active
      const { data: categoryAccounts } = await adminClient
        .from("cloudinary_accounts")
        .select("*")
        .eq("status", "active")
        .eq("file_category", category)
        .order("is_primary", { ascending: false });

      const { data: allAccounts } = await adminClient
        .from("cloudinary_accounts")
        .select("*")
        .eq("status", "active")
        .order("is_primary", { ascending: false });

      // Prefer category-matched accounts, fall back to any active
      const accountPool =
        categoryAccounts && categoryAccounts.length > 0
          ? categoryAccounts
          : allAccounts ?? [];

      // Decode file once
      const binaryStr = atob(file_base64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }

      let cloudinaryResult: any = null;
      let usedAccount: any = null;

      for (const account of accountPool) {
        try {
          const timestamp = Math.round(Date.now() / 1000).toString();
          const params: Record<string, string> = { timestamp };
          const sig = await sha1(buildStringToSign(params, account.api_secret));

          const blob = new Blob([bytes], {
            type: file_type || "application/octet-stream",
          });
          const fd = new FormData();
          fd.append("file", blob, file_name);
          fd.append("api_key", account.api_key);
          fd.append("timestamp", timestamp);
          fd.append("signature", sig);

          const res = await fetch(
            `https://api.cloudinary.com/v1_1/${account.cloud_name}/${endpoint}`,
            { method: "POST", body: fd }
          );

          if (res.ok) {
            cloudinaryResult = await res.json();
            usedAccount = account;
            break;
          }
          await res.text(); // consume body
        } catch {
          continue;
        }
      }

      if (!cloudinaryResult) {
        return new Response(
          JSON.stringify({
            error: "All Cloudinary upload attempts failed",
          }),
          {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Build optimized URL (only for images — raw/video URLs don't support transforms)
      let url = cloudinaryResult.secure_url as string;
      if (category === "images") {
        url = url.replace("/upload/", "/upload/f_auto,q_auto/");
      }
      const publicId = cloudinaryResult.public_id;

      // Store media reference
      await adminClient.from("media_references").insert({
        url,
        public_id: publicId,
        storage_source: "cloudinary",
        cloudinary_account_id: usedAccount.id,
        fallback_url: null,
        owner_type: "general",
      });

      return new Response(
        JSON.stringify({
          url,
          publicId,
          source: "cloudinary",
          fallbackUrl: null,
          accountId: usedAccount.id,
          category,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
