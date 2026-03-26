import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function extractFileId(url: string): string | null {
  // /file/d/FILE_ID/
  let m = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  // /open?id=FILE_ID
  m = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  // /folders/FOLDER_ID  (not a file)
  return null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();

    if (!url || typeof url !== "string") {
      return new Response(
        JSON.stringify({ valid: false, error: "No URL provided." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Basic format check
    if (!url.includes("drive.google.com") && !url.includes("docs.google.com")) {
      return new Response(
        JSON.stringify({ valid: false, error: "This does not appear to be a Google Drive link." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const fileId = extractFileId(url);
    if (!fileId) {
      return new Response(
        JSON.stringify({ valid: false, error: "Could not extract a file ID from this link. Please use a direct file sharing link." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Try to access the file's metadata endpoint (public)
    // Using the export endpoint — a public file will give 200 or redirect to content,
    // a restricted file redirects to accounts.google.com
    const checkUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
    const res = await fetch(checkUrl, { method: "GET", redirect: "manual" });

    const location = res.headers.get("location") || "";

    // Restricted files redirect to a Google sign-in / permission page
    if (
      res.status === 302 &&
      (location.includes("accounts.google.com") ||
        location.includes("ServiceLogin") ||
        location.includes("/sorry/"))
    ) {
      return new Response(
        JSON.stringify({
          valid: false,
          error:
            "This Google Drive link is restricted. Please set sharing to 'Anyone with the link' and try again.",
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // If we get 404, the file doesn't exist or is in trash
    if (res.status === 404) {
      return new Response(
        JSON.stringify({ valid: false, error: "This file was not found on Google Drive. Please check the link." }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Consume body to avoid resource leak
    try { await res.text(); } catch (_) { /* ignore */ }

    // 200 or redirect to a download URL means the file is publicly accessible
    return new Response(
      JSON.stringify({ valid: true, fileId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ valid: false, error: err.message || "Validation failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
