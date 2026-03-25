import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Save, Palette, Code, Image, Globe, Bell } from 'lucide-react';

const APPEARANCE_KEYS = [
  { key: 'logo_url', label: 'Logo URL', type: 'text', section: 'branding' },
  { key: 'favicon_url', label: 'Favicon URL', type: 'text', section: 'branding' },
  { key: 'site_name', label: 'Site Name', type: 'text', section: 'branding' },
  { key: 'site_description', label: 'Site Description', type: 'text', section: 'branding' },
  { key: 'primary_color', label: 'Primary Color', type: 'color', section: 'colors' },
  { key: 'accent_color', label: 'Accent Color', type: 'color', section: 'colors' },
  { key: 'header_announcement', label: 'Header Announcement', type: 'text', section: 'announcement' },
  { key: 'announcement_enabled', label: 'Show Announcement', type: 'toggle', section: 'announcement' },
  { key: 'custom_css', label: 'Custom CSS', type: 'textarea', section: 'advanced' },
  { key: 'custom_header_scripts', label: 'Header Scripts (analytics, etc.)', type: 'textarea', section: 'advanced' },
  { key: 'google_analytics_id', label: 'Google Analytics ID', type: 'text', section: 'advanced' },
  { key: 'footer_text', label: 'Custom Footer Text', type: 'text', section: 'branding' },
  { key: 'contact_email', label: 'Contact Email', type: 'text', section: 'contact' },
  { key: 'contact_phone', label: 'Contact Phone', type: 'text', section: 'contact' },
  { key: 'facebook_url', label: 'Facebook URL', type: 'text', section: 'contact' },
  { key: 'youtube_url', label: 'YouTube URL', type: 'text', section: 'contact' },
  { key: 'maintenance_mode', label: 'Maintenance Mode', type: 'toggle', section: 'advanced' },
];

const AdminAppearance = () => {
  const [formData, setFormData] = useState<Record<string, string>>({});
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin-appearance-settings'],
    queryFn: async () => {
      const { data } = await supabase.from('site_settings').select('*');
      return data ?? [];
    },
  });

  useEffect(() => {
    if (settings) {
      const map: Record<string, string> = {};
      settings.forEach((s) => { map[s.key] = s.value ?? ''; });
      setFormData(map);
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      for (const def of APPEARANCE_KEYS) {
        const existing = settings?.find((s) => s.key === def.key);
        const value = formData[def.key] ?? '';
        if (existing) {
          await supabase.from('site_settings').update({ value, updated_at: new Date().toISOString() }).eq('id', existing.id);
        } else {
          await supabase.from('site_settings').insert({ key: def.key, value });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-appearance-settings'] });
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast.success('Appearance settings saved');
    },
    onError: () => toast.error('Failed to save'),
  });

  const renderField = (def: typeof APPEARANCE_KEYS[number]) => {
    if (def.type === 'toggle') {
      return (
        <div className="flex items-center gap-3" key={def.key}>
          <Switch
            checked={formData[def.key] === 'true'}
            onCheckedChange={(v) => setFormData({ ...formData, [def.key]: v ? 'true' : 'false' })}
          />
          <Label>{def.label}</Label>
        </div>
      );
    }
    if (def.type === 'textarea') {
      return (
        <div key={def.key}>
          <Label className="mb-1 block">{def.label}</Label>
          <Textarea
            value={formData[def.key] ?? ''}
            onChange={(e) => setFormData({ ...formData, [def.key]: e.target.value })}
            rows={4}
            className="font-mono text-sm"
          />
        </div>
      );
    }
    if (def.type === 'color') {
      return (
        <div key={def.key}>
          <Label className="mb-1 block">{def.label}</Label>
          <div className="flex gap-2">
            <input
              type="color"
              value={formData[def.key] || '#0c4a6e'}
              onChange={(e) => setFormData({ ...formData, [def.key]: e.target.value })}
              className="h-10 w-12 rounded border cursor-pointer"
            />
            <Input
              value={formData[def.key] ?? ''}
              onChange={(e) => setFormData({ ...formData, [def.key]: e.target.value })}
              placeholder="#0c4a6e"
            />
          </div>
        </div>
      );
    }
    return (
      <div key={def.key}>
        <Label className="mb-1 block">{def.label}</Label>
        <Input value={formData[def.key] ?? ''} onChange={(e) => setFormData({ ...formData, [def.key]: e.target.value })} />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="font-heading text-2xl font-bold">Appearance & Settings</h2>
        <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
          <Save className="h-4 w-4 mr-2" /> Save All
        </Button>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <Tabs defaultValue="branding">
          <TabsList className="mb-4">
            <TabsTrigger value="branding"><Image className="h-4 w-4 mr-1" /> Branding</TabsTrigger>
            <TabsTrigger value="colors"><Palette className="h-4 w-4 mr-1" /> Colors</TabsTrigger>
            <TabsTrigger value="contact"><Globe className="h-4 w-4 mr-1" /> Contact</TabsTrigger>
            <TabsTrigger value="announcement"><Bell className="h-4 w-4 mr-1" /> Announcement</TabsTrigger>
            <TabsTrigger value="advanced"><Code className="h-4 w-4 mr-1" /> Advanced</TabsTrigger>
          </TabsList>

          {['branding', 'colors', 'contact', 'announcement', 'advanced'].map((section) => (
            <TabsContent key={section} value={section}>
              <Card>
                <CardHeader><CardTitle className="capitalize">{section}</CardTitle></CardHeader>
                <CardContent className="space-y-5">
                  {APPEARANCE_KEYS.filter(d => d.section === section).map(renderField)}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  );
};

export default AdminAppearance;
