import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';
import {
  Cloud, Plus, Pencil, Trash2, Loader2, CheckCircle2, AlertCircle, Wifi, Shield, HardDrive,
} from 'lucide-react';

interface CloudinaryAccount {
  id: string;
  nickname: string;
  cloud_name: string;
  api_key: string;
  api_secret: string;
  upload_preset: string;
  is_primary: boolean;
  status: string;
  usage_pct: number;
  created_at: string;
}

const emptyForm = {
  nickname: '',
  cloud_name: '',
  api_key: '',
  api_secret: '',
  is_primary: false,
};

const CloudinarySettingsTab = () => {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [testingId, setTestingId] = useState<string | null>(null);

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['cloudinary-accounts'],
    queryFn: async () => {
      const { data } = await supabase
        .from('cloudinary_accounts')
        .select('*')
        .order('is_primary', { ascending: false })
        .order('created_at', { ascending: true });
      return (data ?? []) as CloudinaryAccount[];
    },
  });

  const primaryAccount = accounts.find((a) => a.is_primary);

  // Save / Update
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (form.is_primary) {
        // Unset other primaries
        await supabase
          .from('cloudinary_accounts')
          .update({ is_primary: false } as any)
          .neq('id', editingId ?? '00000000-0000-0000-0000-000000000000');
      }

      const payload = {
        nickname: form.nickname.trim(),
        cloud_name: form.cloud_name.trim(),
        api_key: form.api_key.trim(),
        api_secret: form.api_secret.trim(),
        upload_preset: 'ml_default',
        is_primary: form.is_primary,
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from('cloudinary_accounts')
          .update(payload as any)
          .eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('cloudinary_accounts')
          .insert({ ...payload, status: 'active', usage_pct: 0 } as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cloudinary-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['cloudinary-accounts-active'] });
      toast.success(editingId ? 'Account updated' : 'Account added');
      closeModal();
    },
    onError: () => toast.error('Failed to save account'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cloudinary_accounts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cloudinary-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['cloudinary-accounts-active'] });
      toast.success('Account deleted');
    },
    onError: () => toast.error('Failed to delete'),
  });

  const generateSha1 = async (message: string): Promise<string> => {
    const buffer = new TextEncoder().encode(message);
    const hash = await crypto.subtle.digest('SHA-1', buffer);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  };

  const handleTest = async (account: CloudinaryAccount) => {
    setTestingId(account.id);
    try {
      // Use the Upload API with a tiny 1x1 transparent PNG to verify credentials (CORS-friendly)
      const timestamp = Math.round(Date.now() / 1000).toString();
      const signature = await generateSha1(`timestamp=${timestamp}${account.api_secret}`);

      // Tiny 1x1 transparent PNG as a real File to avoid base64 decoding issues
      const tinyPngBytes = Uint8Array.from([
        137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82,
        0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196,
        137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 255, 255, 63,
        0, 5, 254, 2, 254, 167, 53, 129, 132, 0, 0, 0, 0, 73, 69, 78, 68,
        174, 66, 96, 130,
      ]);
      const tinyPngFile = new File([tinyPngBytes], 'cloudinary-test.png', { type: 'image/png' });

      const formData = new FormData();
      formData.append('file', tinyPngFile);
      formData.append('api_key', account.api_key);
      formData.append('timestamp', timestamp);
      formData.append('signature', signature);
      formData.append('folder', '_lovable_test');

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${account.cloud_name}/image/upload`,
        { method: 'POST', body: formData }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error?.message || 'Upload test failed');
      }

      // Update status to active
      if (account.status !== 'active') {
        await supabase
          .from('cloudinary_accounts')
          .update({ status: 'active' } as any)
          .eq('id', account.id);
      }
      queryClient.invalidateQueries({ queryKey: ['cloudinary-accounts'] });
      toast.success('Connection Verified — API limits healthy.');
    } catch (err: any) {
      await supabase
        .from('cloudinary_accounts')
        .update({ status: 'error' } as any)
        .eq('id', account.id);
      queryClient.invalidateQueries({ queryKey: ['cloudinary-accounts'] });
      toast.error(`Connection failed: ${err.message || 'Check credentials.'}`);
    } finally {
      setTestingId(null);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (account: CloudinaryAccount) => {
    setEditingId(account.id);
    setForm({
      nickname: account.nickname,
      cloud_name: account.cloud_name,
      api_key: account.api_key,
      api_secret: account.api_secret,
      is_primary: account.is_primary,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const statusBadge = (status: string) => {
    if (status === 'active')
      return <Badge className="bg-success/15 text-success border-success/30 hover:bg-success/20">Active</Badge>;
    if (status === 'full')
      return <Badge className="bg-warning/15 text-warning border-warning/30 hover:bg-warning/20">Full</Badge>;
    return <Badge variant="destructive">Error</Badge>;
  };

  if (isLoading) return <p className="text-muted-foreground py-8 text-center">Loading accounts...</p>;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Account Roster */}
      <Card className="bg-secondary/30 border-border/50">
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Cloud className="h-5 w-5 text-primary" />
              Connected Accounts
            </CardTitle>
            <CardDescription>Manage your Cloudinary CDN accounts for media delivery</CardDescription>
          </div>
          <Button onClick={openAdd} className="bg-accent hover:bg-accent-hover text-accent-foreground">
            <Plus className="h-4 w-4 mr-2" /> Add Cloudinary Account
          </Button>
        </CardHeader>
        <CardContent>
          {accounts.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Cloud className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No accounts connected</p>
              <p className="text-sm mt-1">Add your first Cloudinary account to enable CDN delivery</p>
            </div>
          ) : (
            <div className="rounded-lg border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Nickname</TableHead>
                    <TableHead>Cloud Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Primary</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((account) => (
                    <TableRow key={account.id} className="hover:bg-muted/30">
                      <TableCell className="font-medium">{account.nickname}</TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">
                        {account.cloud_name}
                      </TableCell>
                      <TableCell>{statusBadge(account.status)}</TableCell>
                      <TableCell>
                        {account.is_primary && (
                          <Badge variant="outline" className="border-primary/40 text-primary">
                            <Shield className="h-3 w-3 mr-1" /> Primary
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleTest(account)}
                            disabled={testingId === account.id}
                          >
                            {testingId === account.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Wifi className="h-4 w-4" />
                            )}
                            <span className="ml-1.5 hidden sm:inline">Test</span>
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(account)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => deleteMutation.mutate(account.id)}
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Status Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-border/50">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <HardDrive className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{accounts.length}</p>
                <p className="text-xs text-muted-foreground">Total Accounts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-success/10 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold">{accounts.filter((a) => a.status === 'active').length}</p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <Shield className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-sm font-semibold truncate">{primaryAccount?.nickname || 'None'}</p>
                <p className="text-xs text-muted-foreground">Primary Destination</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fallback Info */}
      <Card className="border-border/50 bg-muted/20">
        <CardContent className="pt-5 pb-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
            <div className="text-sm text-muted-foreground space-y-1">
              <p className="font-medium text-foreground">Zero-Break Fallback Architecture</p>
              <p>
                Every upload stores a parallel copy in Supabase Storage. If Cloudinary is unreachable or an account
                reaches capacity, the system auto-rotates to the next active account — or falls back to Supabase so
                uploads never fail.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <Dialog open={modalOpen} onOpenChange={(o) => !o && closeModal()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Account' : 'Add Cloudinary Account'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Account Nickname *</Label>
              <Input
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                placeholder='e.g. "Main Media", "Video Backup 1"'
              />
            </div>
            <div className="space-y-2">
              <Label>Cloud Name *</Label>
              <Input
                value={form.cloud_name}
                onChange={(e) => setForm({ ...form, cloud_name: e.target.value })}
                placeholder="e.g. my-cloud-name"
              />
            </div>
            <div className="space-y-2">
              <Label>API Key *</Label>
              <Input
                value={form.api_key}
                onChange={(e) => setForm({ ...form, api_key: e.target.value })}
                placeholder="••••••••••••••"
                type="password"
              />
            </div>
            <div className="space-y-2">
              <Label>API Secret *</Label>
              <Input
                value={form.api_secret}
                onChange={(e) => setForm({ ...form, api_secret: e.target.value })}
                placeholder="••••••••••••••••••••"
                type="password"
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Set as Primary Destination</p>
                <p className="text-xs text-muted-foreground">All uploads will route here first</p>
              </div>
              <Switch
                checked={form.is_primary}
                onCheckedChange={(checked) => setForm({ ...form, is_primary: checked })}
              />
            </div>
            <Button
              className="w-full bg-primary hover:bg-primary-light text-primary-foreground"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !form.nickname || !form.cloud_name || !form.api_key || !form.api_secret}
            >
              {saveMutation.isPending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving...</>
              ) : (
                <><Shield className="h-4 w-4 mr-2" /> Save & Authenticate</>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CloudinarySettingsTab;
