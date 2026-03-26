import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

interface CloudinaryAccount {
  id: string;
  nickname: string;
  cloud_name: string;
  api_key: string;
  api_secret: string;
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

  const { data: accounts = [] } = useQuery({
    queryKey: ['cloudinary-accounts-active'],
    queryFn: async () => {
      const { data } = await supabase
        .from('cloudinary_accounts')
        .select('id, nickname, cloud_name, api_key, api_secret, is_primary, status')
        .eq('status', 'active')
        .order('is_primary', { ascending: false });
      return (data ?? []) as CloudinaryAccount[];
    },
    staleTime: 60_000,
  });

  const isConfigured = accounts.length > 0;

  const generateSha1 = async (message: string): Promise<string> => {
    const buffer = new TextEncoder().encode(message);
    const hash = await crypto.subtle.digest('SHA-1', buffer);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };

  const uploadToCloudinary = async (
    file: File,
    account: CloudinaryAccount
  ): Promise<{ url: string; publicId: string }> => {
    const timestamp = Math.round(Date.now() / 1000).toString();
    // Cloudinary signed upload: SHA1("timestamp={ts}{api_secret}")
    const signature = await generateSha1(`timestamp=${timestamp}${account.api_secret}`);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', account.api_key);
    formData.append('timestamp', timestamp);
    formData.append('signature', signature);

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
      for (const account of accounts) {
        try {
          const { url, publicId } = await uploadToCloudinary(file, account);

          let fallbackUrl: string | undefined;
          try {
            fallbackUrl = await uploadToSupabase(file);
          } catch {
            // fallback upload failed, not critical
          }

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
          continue;
        }
      }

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
