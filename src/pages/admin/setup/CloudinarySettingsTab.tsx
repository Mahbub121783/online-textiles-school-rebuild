import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useSettings } from '@/hooks/useSettings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Cloud, CheckCircle2, AlertCircle, Upload, Info } from 'lucide-react';

const KEYS = ['cloudinary_cloud_name', 'cloudinary_upload_preset', 'cloudinary_api_key'] as const;

const CloudinarySettingsTab = () => {
  const { data: settings, isLoading } = useSettings();
  const queryClient = useQueryClient();

  const [cloudName, setCloudName] = useState('');
  const [uploadPreset, setUploadPreset] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  useEffect(() => {
    if (settings) {
      setCloudName(settings.cloudinary_cloud_name || '');
      setUploadPreset(settings.cloudinary_upload_preset || '');
      setApiKey(settings.cloudinary_api_key || '');
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const pairs: { key: string; value: string }[] = [
        { key: 'cloudinary_cloud_name', value: cloudName.trim() },
        { key: 'cloudinary_upload_preset', value: uploadPreset.trim() },
        { key: 'cloudinary_api_key', value: apiKey.trim() },
      ];
      for (const { key, value } of pairs) {
        const { data: existing } = await supabase
          .from('site_settings')
          .select('id')
          .eq('key', key)
          .maybeSingle();
        if (existing) {
          await supabase.from('site_settings').update({ value }).eq('key', key);
        } else {
          await supabase.from('site_settings').insert({ key, value });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast.success('Cloudinary settings saved');
    },
    onError: () => toast.error('Failed to save settings'),
  });

  const handleTest = async () => {
    if (!cloudName || !uploadPreset) {
      toast.error('Cloud Name and Upload Preset are required');
      return;
    }
    setTestStatus('testing');
    try {
      // Create a tiny test image (1x1 transparent PNG)
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/png'));

      const fd = new FormData();
      fd.append('file', blob, 'test.png');
      fd.append('upload_preset', uploadPreset.trim());

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName.trim()}/image/upload`, {
        method: 'POST',
        body: fd,
      });
      if (!res.ok) throw new Error('Upload failed');
      setTestStatus('success');
      toast.success('Cloudinary connection verified!');
    } catch {
      setTestStatus('error');
      toast.error('Test upload failed. Check your Cloud Name and Upload Preset.');
    }
  };

  if (isLoading) return <p className="text-muted-foreground">Loading settings...</p>;

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Info Card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm space-y-2">
              <p className="font-medium">How to set up Cloudinary</p>
              <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                <li>Create a free account at <a href="https://cloudinary.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">cloudinary.com</a></li>
                <li>Find your <strong>Cloud Name</strong> in the Dashboard</li>
                <li>Go to <strong>Settings → Upload</strong> and create an <strong>Unsigned Upload Preset</strong></li>
                <li>Enter both values below and click <strong>Test Connection</strong></li>
              </ol>
              <p className="text-muted-foreground">If Cloudinary is not configured, uploads will use Supabase Storage as a fallback.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Settings Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            Cloudinary Configuration
          </CardTitle>
          <CardDescription>
            Configure Cloudinary for optimized image delivery with automatic WebP/AVIF conversion.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cloud-name">Cloud Name *</Label>
            <Input
              id="cloud-name"
              value={cloudName}
              onChange={(e) => setCloudName(e.target.value)}
              placeholder="e.g. my-cloud-name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="upload-preset">Upload Preset (Unsigned) *</Label>
            <Input
              id="upload-preset"
              value={uploadPreset}
              onChange={(e) => setUploadPreset(e.target.value)}
              placeholder="e.g. ml_default"
            />
            <p className="text-xs text-muted-foreground">Must be an unsigned preset for browser uploads</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="api-key">API Key (Optional)</Label>
            <Input
              id="api-key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="For signed uploads (optional)"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
            </Button>
            <Button variant="outline" onClick={handleTest} disabled={testStatus === 'testing'}>
              {testStatus === 'testing' ? (
                <><Upload className="h-4 w-4 mr-2 animate-spin" /> Testing...</>
              ) : testStatus === 'success' ? (
                <><CheckCircle2 className="h-4 w-4 mr-2 text-green-500" /> Connected</>
              ) : testStatus === 'error' ? (
                <><AlertCircle className="h-4 w-4 mr-2 text-destructive" /> Retry Test</>
              ) : (
                <><Upload className="h-4 w-4 mr-2" /> Test Connection</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Status */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-sm">
            <div className={`h-2.5 w-2.5 rounded-full ${cloudName && uploadPreset ? 'bg-green-500' : 'bg-muted-foreground/40'}`} />
            <span className="text-muted-foreground">
              {cloudName && uploadPreset
                ? 'Cloudinary is configured — all uploads will use Cloudinary CDN'
                : 'Not configured — uploads will use Supabase Storage'}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CloudinarySettingsTab;
