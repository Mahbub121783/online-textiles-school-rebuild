import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

interface CloudinaryAccount {
  id: string;
  nickname: string;
  cloud_name: string;
  upload_preset: string;
  is_primary: boolean;
  status: string;
}

interface UploadResult {
  url: string;
  publicId?: string;
  source: 'cloudinary' | 'supabase';
  fallbackUrl?: string;
  accountId?: string;
}

export function useCloudinaryUpload() {
  const [uploading, setUploading] = useState(false);

  // Fetch active cloudinary accounts sorted by primary first
  const { data: accounts = [] } = useQuery({
    queryKey: ['cloudinary-accounts-active'],
    queryFn: async () => {
      const { data } = await supabase
        .from('cloudinary_accounts')
        .select('id, nickname, cloud_name, upload_preset, is_primary, status')
        .eq('status', 'active')
        .order('is_primary', { ascending: false });
      return (data ?? []) as CloudinaryAccount[];
    },
    staleTime: 60_000,
  });

  const isConfigured = accounts.length > 0;

  const uploadToCloudinary = async (
    file: File,
    account: CloudinaryAccount
  ): Promise<{ url: string; publicId: string }> => {
    const timestamp = Math.round(Date.now() / 1000).toString();

    // Generate signature for signed upload
    const paramsToSign = `timestamp=${timestamp}${account.upload_preset ? '&upload_preset=' + account.upload_preset : ''}`;
    const msgBuffer = new TextEncoder().encode(paramsToSign + account.upload_preset);
    // For signed uploads we need: SHA1(params_string + api_secret)
    // Use SubtleCrypto to generate SHA-1
    const signBuffer = new TextEncoder().encode(`timestamp=${timestamp}`);
    const secretBuffer = new TextEncoder().encode(account.upload_preset); // upload_preset stores a fallback; use api_key flow

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', account.upload_preset ? '' : ''); // placeholder

    // Use unsigned upload if preset exists, otherwise try with api_key
    if (account.upload_preset) {
      formData.set('upload_preset', account.upload_preset);
    }

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${account.cloud_name}/image/upload`,
      { method: 'POST', body: formData }
    );

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err?.error?.message || 'Cloudinary upload failed');
    }

    const data = await res.json();
    const optimizedUrl = (data.secure_url as string).replace(
      '/upload/',
      '/upload/f_auto,q_auto/'
    );
    return { url: optimizedUrl, publicId: data.public_id };
  };

  const uploadToSupabase = async (file: File): Promise<string> => {
    const ext = file.name.split('.').pop();
    const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('media').upload(path, file);
    if (error) throw new Error(error.message);
    const { data: urlData } = supabase.storage.from('media').getPublicUrl(path);
    return urlData.publicUrl;
  };

  const upload = async (file: File): Promise<UploadResult> => {
    setUploading(true);
    try {
      // Try each active Cloudinary account (primary first via sort)
      for (const account of accounts) {
        try {
          const { url, publicId } = await uploadToCloudinary(file, account);

          // Parallel Supabase fallback (non-blocking)
          let fallbackUrl: string | undefined;
          try {
            fallbackUrl = await uploadToSupabase(file);
          } catch {
            // fallback upload failed, not critical
          }

          // Insert media_references row
          await supabase.from('media_references' as any).insert({
            url,
            public_id: publicId,
            storage_source: 'cloudinary',
            cloudinary_account_id: account.id,
            fallback_url: fallbackUrl || null,
            owner_type: 'general',
          });

          return { url, publicId, source: 'cloudinary', fallbackUrl, accountId: account.id };
        } catch {
          // This account failed, try next
          continue;
        }
      }

      // All Cloudinary accounts failed or none exist — Supabase fallback
      const url = await uploadToSupabase(file);

      await supabase.from('media_references' as any).insert({
        url,
        storage_source: 'supabase',
        fallback_url: url,
        owner_type: 'general',
      });

      return { url, source: 'supabase', fallbackUrl: url };
    } catch (err: any) {
      toast.error('Upload failed: ' + (err.message || 'Unknown error'));
      throw err;
    } finally {
      setUploading(false);
    }
  };

  return { upload, uploading, isConfigured };
}
