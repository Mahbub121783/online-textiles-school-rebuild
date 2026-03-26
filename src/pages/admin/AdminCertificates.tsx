import { useState, useRef, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Award, Plus, Trash2, Eye, Upload, Save, GripVertical } from 'lucide-react';
import { useCloudinaryUpload } from '@/hooks/useCloudinaryUpload';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { CertificateField, CertificateData } from '@/lib/certificateRenderer';
import { renderCertificateToCanvas } from '@/lib/certificateRenderer';

const DEFAULT_FIELDS: CertificateField[] = [
  { key: 'custom_text', label: 'Custom Text', x: 50, y: 20, fontSize: 28, fontColor: '#1a1a1a', fontWeight: 'bold', visible: true, value: 'Certificate of Completion' },
  { key: 'student_name', label: 'Student Name', x: 50, y: 42, fontSize: 32, fontColor: '#1a1a1a', fontWeight: 'bold', visible: true },
  { key: 'course_title', label: 'Course Title', x: 50, y: 55, fontSize: 20, fontColor: '#333333', fontWeight: 'semibold', visible: true },
  { key: 'completion_date', label: 'Completion Date', x: 50, y: 68, fontSize: 14, fontColor: '#555555', fontWeight: 'normal', visible: true },
  { key: 'certificate_number', label: 'Certificate #', x: 50, y: 88, fontSize: 11, fontColor: '#888888', fontWeight: 'normal', visible: true },
  { key: 'instructor_signature', label: 'Instructor Signature', x: 25, y: 82, fontSize: 14, fontColor: '#333333', fontWeight: 'normal', visible: true },
];

const SAMPLE_DATA: CertificateData = {
  student_name: 'John Doe',
  course_title: 'Advanced Industrial Weaving',
  certificate_number: 'CERT-2026-0001',
  completion_date: 'March 25, 2026',
  instructor_signature: 'Prof. Rahman',
};

const AdminCertificates = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('templates');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  const [fields, setFields] = useState<CertificateField[]>(DEFAULT_FIELDS);
  const [downloadRule, setDownloadRule] = useState('course_complete');
  const [minScorePct, setMinScorePct] = useState(60);
  const [selectedField, setSelectedField] = useState<number | null>(null);
  const [assignedCourses, setAssignedCourses] = useState<string[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const { upload, uploading } = useCloudinaryUpload();

  // Drag state
  const [dragging, setDragging] = useState<number | null>(null);

  const { data: templates = [], isLoading: templatesLoading } = useQuery({
    queryKey: ['certificate-templates'],
    queryFn: async () => {
      const { data } = await supabase.from('certificate_templates').select('*').order('created_at', { ascending: false });
      return data ?? [];
    },
  });

  const { data: courses = [] } = useQuery({
    queryKey: ['all-courses-for-cert'],
    queryFn: async () => {
      const { data } = await supabase.from('courses').select('id, title, cert_template_id').order('title');
      return data ?? [];
    },
  });

  const { data: issuedCerts = [], isLoading: certsLoading } = useQuery({
    queryKey: ['all-issued-certificates'],
    queryFn: async () => {
      const { data } = await supabase
        .from('certificates')
        .select('*, user_profiles!certificates_user_id_fkey(full_name), courses!certificates_course_id_fkey(title)')
        .order('issued_at', { ascending: false })
        .limit(200);
      return data ?? [];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: templateName,
        background_url: backgroundUrl,
        fields_config: fields as any,
        download_rule: downloadRule,
        min_score_pct: minScorePct,
      };

      if (editingId) {
        const { error } = await supabase.from('certificate_templates').update(payload).eq('id', editingId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('certificate_templates').insert(payload).select().single();
        if (error) throw error;
        setEditingId(data.id);
      }

      // Update course assignments
      // First remove old assignments
      if (editingId) {
        await supabase.from('courses').update({ cert_template_id: null } as any).eq('cert_template_id', editingId);
      }
      // Assign new courses
      const templateId = editingId || (await supabase.from('certificate_templates').select('id').eq('name', templateName).single()).data?.id;
      if (templateId && assignedCourses.length > 0) {
        for (const cid of assignedCourses) {
          await supabase.from('courses').update({ cert_template_id: templateId } as any).eq('id', cid);
        }
      }
    },
    onSuccess: () => {
      toast.success('Template saved!');
      queryClient.invalidateQueries({ queryKey: ['certificate-templates'] });
      queryClient.invalidateQueries({ queryKey: ['all-courses-for-cert'] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from('courses').update({ cert_template_id: null } as any).eq('cert_template_id', id);
      const { error } = await supabase.from('certificate_templates').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Template deleted');
      queryClient.invalidateQueries({ queryKey: ['certificate-templates'] });
    },
  });

  const loadTemplate = (tpl: any) => {
    setEditingId(tpl.id);
    setTemplateName(tpl.name);
    setBackgroundUrl(tpl.background_url);
    setFields(tpl.fields_config || DEFAULT_FIELDS);
    setDownloadRule(tpl.download_rule || 'course_complete');
    setMinScorePct(tpl.min_score_pct || 60);
    setAssignedCourses(courses.filter((c: any) => c.cert_template_id === tpl.id).map((c: any) => c.id));
    setActiveTab('builder');
  };

  const resetBuilder = () => {
    setEditingId(null);
    setTemplateName('');
    setBackgroundUrl(null);
    setFields(DEFAULT_FIELDS);
    setDownloadRule('course_complete');
    setMinScorePct(60);
    setAssignedCourses([]);
    setSelectedField(null);
  };

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await upload(file);
      setBackgroundUrl(result.url);
      toast.success('Background uploaded');
    } catch {}
  };

  const updateField = (idx: number, updates: Partial<CertificateField>) => {
    setFields(prev => prev.map((f, i) => i === idx ? { ...f, ...updates } : f));
  };

  // Render preview
  const renderPreview = useCallback(async () => {
    if (!canvasRef.current) return;
    const container = previewContainerRef.current;
    const displayW = container?.clientWidth || 600;
    const displayH = displayW / (1122 / 793);

    const offscreen = await renderCertificateToCanvas(backgroundUrl, fields, SAMPLE_DATA);
    const ctx = canvasRef.current.getContext('2d')!;
    canvasRef.current.width = displayW;
    canvasRef.current.height = displayH;
    ctx.drawImage(offscreen, 0, 0, displayW, displayH);
  }, [backgroundUrl, fields]);

  useEffect(() => {
    if (activeTab === 'builder') {
      const t = setTimeout(renderPreview, 100);
      return () => clearTimeout(t);
    }
  }, [activeTab, renderPreview]);

  // Handle drag on canvas
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    // Find closest visible field
    let closest = -1;
    let minDist = 8; // threshold in %
    fields.forEach((f, i) => {
      if (!f.visible) return;
      const dist = Math.sqrt((f.x - xPct) ** 2 + (f.y - yPct) ** 2);
      if (dist < minDist) { minDist = dist; closest = i; }
    });
    if (closest >= 0) {
      setDragging(closest);
      setSelectedField(closest);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragging === null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xPct = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
    updateField(dragging, { x: Math.round(xPct), y: Math.round(yPct) });
  };

  const handleCanvasMouseUp = () => setDragging(null);

  const toggleCourseAssignment = (courseId: string) => {
    setAssignedCourses(prev => prev.includes(courseId) ? prev.filter(id => id !== courseId) : [...prev, courseId]);
  };

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Certificate Management</h2>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="builder">Builder</TabsTrigger>
          <TabsTrigger value="issued">Issued Certificates</TabsTrigger>
        </TabsList>

        {/* ── Templates Tab ── */}
        <TabsContent value="templates" className="space-y-4">
          <Button onClick={() => { resetBuilder(); setActiveTab('builder'); }} className="gap-2">
            <Plus className="h-4 w-4" /> New Template
          </Button>
          {templatesLoading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
          ) : templates.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Award className="h-12 w-12 mx-auto mb-3 text-muted" />
              <p>No templates yet. Create your first certificate template.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {templates.map((tpl: any) => {
                const assignedCount = courses.filter((c: any) => c.cert_template_id === tpl.id).length;
                return (
                  <div key={tpl.id} className="border rounded-xl p-4 flex items-center gap-4 bg-card hover:shadow-sm transition-shadow">
                    <div className="w-24 h-16 rounded-lg bg-muted overflow-hidden shrink-0 border">
                      {tpl.background_url ? (
                        <img src={tpl.background_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground"><Award className="h-6 w-6" /></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-heading font-bold text-sm">{tpl.name}</h4>
                      <div className="flex gap-2 mt-1 flex-wrap">
                        <Badge variant="secondary" className="text-xs">{tpl.download_rule === 'gradebook_pass' ? `Score ≥ ${tpl.min_score_pct}%` : tpl.download_rule === 'course_complete' ? 'Course Complete' : 'Anytime'}</Badge>
                        <Badge variant="outline" className="text-xs">{assignedCount} course{assignedCount !== 1 ? 's' : ''}</Badge>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => loadTemplate(tpl)}><Eye className="h-4 w-4" /></Button>
                      <Button size="sm" variant="outline" className="text-destructive" onClick={() => deleteMutation.mutate(tpl.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ── Builder Tab ── */}
        <TabsContent value="builder" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6">
            {/* Left Panel: Settings */}
            <div className="space-y-5 overflow-y-auto max-h-[80vh]">
              <div className="bg-card border rounded-xl p-5 space-y-4">
                <h4 className="font-heading font-semibold text-sm">Template Settings</h4>
                <div>
                  <Label className="text-xs">Template Name</Label>
                  <Input value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder="e.g. Classic Gold" />
                </div>
                <div>
                  <Label className="text-xs">Background Image</Label>
                  <div className="flex gap-2 items-center mt-1">
                    <label className="cursor-pointer">
                      <input type="file" accept="image/png,image/jpeg,image/jpg" className="hidden" onChange={handleBgUpload} />
                      <Button asChild size="sm" variant="outline" disabled={uploading}>
                        <span><Upload className="h-3.5 w-3.5 mr-1" />{uploading ? 'Uploading...' : 'Upload'}</span>
                      </Button>
                    </label>
                    {backgroundUrl && <span className="text-xs text-green-600 truncate max-w-[180px]">✓ Image set</span>}
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Download Rule</Label>
                  <Select value={downloadRule} onValueChange={setDownloadRule}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="gradebook_pass">Based on Gradebook Score</SelectItem>
                      <SelectItem value="course_complete">Course Completion Only</SelectItem>
                      <SelectItem value="anytime">Always Available</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {downloadRule === 'gradebook_pass' && (
                  <div>
                    <Label className="text-xs">Minimum Score: {minScorePct}%</Label>
                    <Slider value={[minScorePct]} onValueChange={v => setMinScorePct(v[0])} min={10} max={100} step={5} />
                  </div>
                )}
              </div>

              {/* Course assignment */}
              <div className="bg-card border rounded-xl p-5 space-y-3">
                <h4 className="font-heading font-semibold text-sm">Assign to Courses</h4>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {courses.map((c: any) => (
                    <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={assignedCourses.includes(c.id)} onChange={() => toggleCourseAssignment(c.id)} className="rounded" />
                      <span className="truncate">{c.title}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Field settings */}
              <div className="bg-card border rounded-xl p-5 space-y-3">
                <h4 className="font-heading font-semibold text-sm">Fields</h4>
                {fields.map((f, i) => (
                  <div key={i} className={`p-3 rounded-lg border text-xs cursor-pointer transition-colors ${selectedField === i ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}`} onClick={() => setSelectedField(i)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <GripVertical className="h-3 w-3 text-muted-foreground" />
                        <span className="font-medium">{f.label}</span>
                      </div>
                      <Switch checked={f.visible} onCheckedChange={v => updateField(i, { visible: v })} />
                    </div>
                    {selectedField === i && f.visible && (
                      <div className="mt-3 space-y-2 border-t pt-3">
                        {f.key === 'custom_text' && (
                          <div>
                            <Label className="text-[10px]">Text Content</Label>
                            <Input value={f.value || ''} onChange={e => updateField(i, { value: e.target.value })} className="h-8 text-xs" />
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-[10px]">X: {f.x}%</Label>
                            <Slider value={[f.x]} onValueChange={v => updateField(i, { x: v[0] })} min={0} max={100} />
                          </div>
                          <div>
                            <Label className="text-[10px]">Y: {f.y}%</Label>
                            <Slider value={[f.y]} onValueChange={v => updateField(i, { y: v[0] })} min={0} max={100} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-[10px]">Font Size</Label>
                            <Input type="number" value={f.fontSize} onChange={e => updateField(i, { fontSize: Number(e.target.value) })} className="h-8 text-xs" />
                          </div>
                          <div>
                            <Label className="text-[10px]">Color</Label>
                            <input type="color" value={f.fontColor} onChange={e => updateField(i, { fontColor: e.target.value })} className="w-full h-8 rounded cursor-pointer" />
                          </div>
                        </div>
                        <div>
                          <Label className="text-[10px]">Weight</Label>
                          <Select value={f.fontWeight} onValueChange={(v: any) => updateField(i, { fontWeight: v })}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="normal">Normal</SelectItem>
                              <SelectItem value="semibold">Semi Bold</SelectItem>
                              <SelectItem value="bold">Bold</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <Button onClick={() => saveMutation.mutate()} disabled={!templateName || saveMutation.isPending} className="flex-1 gap-2">
                  <Save className="h-4 w-4" /> {saveMutation.isPending ? 'Saving...' : editingId ? 'Update Template' : 'Save Template'}
                </Button>
                <Button variant="outline" onClick={renderPreview}><Eye className="h-4 w-4" /></Button>
              </div>
            </div>

            {/* Right Panel: Visual Preview */}
            <div ref={previewContainerRef} className="flex flex-col items-center">
              <p className="text-xs text-muted-foreground mb-2">Drag fields on the canvas to reposition • Click a field in the left panel to edit</p>
              <div className="w-full border rounded-xl overflow-hidden bg-muted/30 shadow-inner">
                <canvas
                  ref={canvasRef}
                  className="w-full cursor-move"
                  style={{ aspectRatio: '1122/793' }}
                  onMouseDown={handleCanvasMouseDown}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseUp={handleCanvasMouseUp}
                  onMouseLeave={handleCanvasMouseUp}
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ── Issued Certificates Tab ── */}
        <TabsContent value="issued" className="space-y-4">
          {certsLoading ? (
            <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : issuedCerts.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Award className="h-12 w-12 mx-auto mb-3 text-muted" />
              <p>No certificates have been issued yet.</p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Certificate #</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead className="text-center">Score</TableHead>
                    <TableHead className="text-center">Downloads</TableHead>
                    <TableHead className="text-right">Issued</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {issuedCerts.map((cert: any) => (
                    <TableRow key={cert.id}>
                      <TableCell className="font-mono text-xs">{cert.certificate_number}</TableCell>
                      <TableCell>{cert.user_profiles?.full_name || 'Student'}</TableCell>
                      <TableCell className="text-muted-foreground">{cert.courses?.title || '—'}</TableCell>
                      <TableCell className="text-center">
                        {cert.score_percentage != null ? (
                          <Badge variant={Number(cert.score_percentage) >= 80 ? 'default' : 'secondary'}>{cert.score_percentage}%</Badge>
                        ) : '—'}
                      </TableCell>
                      <TableCell className="text-center">{cert.download_count || 0}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {cert.issued_at ? format(new Date(cert.issued_at), 'MMM dd, yyyy') : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminCertificates;
