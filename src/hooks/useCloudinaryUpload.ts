import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSettings } from '@/hooks/useSettings';
import { toast } from 'sonner';

interface UploadResult {
  url: string;
  source: 'cloudinary' | 'supabase';
}

export function useCloudinaryUpload() {
  const [uploading, setUploading] = useState(false);
  const { data: settings } = useSettings();

  const cloudName = settings?.cloudinary_cloud_name || '';
  const uploadPreset = settings?.cloudinary_upload_preset || '';
  const isConfigured = !!(cloudName && uploadPreset);

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: 'POST', body: formData }
    );

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err?.error?.message || 'Cloudinary upload failed');
    }

    const data = await res.json();
    // Apply auto-format and quality transforms for optimized delivery
    const optimizedUrl = (data.secure_url as string).replace(
      '/upload/',
      '/upload/f_auto,q_auto/'
    );
    return optimizedUrl;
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
      if (isConfigured) {
        const url = await uploadToCloudinary(file);
        return { url, source: 'cloudinary' };
      }
      const url = await uploadToSupabase(file);
      return { url, source: 'supabase' };
    } catch (err: any) {
      toast.error('Upload failed: ' + (err.message || 'Unknown error'));
      throw err;
    } finally {
      setUploading(false);
    }
  };

  return { upload, uploading, isConfigured };
}
