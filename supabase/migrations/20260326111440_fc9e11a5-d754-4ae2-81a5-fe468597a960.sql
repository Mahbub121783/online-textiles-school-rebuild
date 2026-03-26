CREATE OR REPLACE FUNCTION public.increment_ebook_download(_ebook_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  UPDATE ebooks SET download_count = COALESCE(download_count, 0) + 1 WHERE id = _ebook_id;
$$;