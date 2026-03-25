import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Award } from 'lucide-react';

const templates = [
  { id: 'classic', name: 'Classic Gold', border: 'border-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/20' },
  { id: 'modern', name: 'Modern Teal', border: 'border-primary', bg: 'bg-primary/5' },
  { id: 'minimal', name: 'Minimal White', border: 'border-border', bg: 'bg-card' },
];

const AdminCertificates = () => {
  const [template, setTemplate] = useState('classic');
  const [fields, setFields] = useState({
    studentName: true,
    courseTitle: true,
    completionDate: true,
    instructorSignature: true,
    certificateId: true,
  });

  const toggleField = (key: string) => setFields((p) => ({ ...p, [key]: !(p as any)[key] }));
  const selected = templates.find((t) => t.id === template) || templates[0];

  return (
    <div className="space-y-6">
      <h2 className="font-heading text-2xl font-bold">Certificate Builder</h2>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
        {/* Controls */}
        <div className="space-y-6">
          <div className="bg-card border rounded-xl p-6 space-y-4">
            <h4 className="font-heading font-semibold">Template</h4>
            <Select value={template} onValueChange={setTemplate}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="bg-card border rounded-xl p-6 space-y-4">
            <h4 className="font-heading font-semibold">Dynamic Fields</h4>
            {Object.entries(fields).map(([key, val]) => (
              <div key={key} className="flex items-center justify-between">
                <Label className="text-sm capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</Label>
                <Switch checked={val} onCheckedChange={() => toggleField(key)} />
              </div>
            ))}
          </div>
          <Button className="w-full bg-accent hover:bg-accent-hover text-accent-foreground">Save Template</Button>
        </div>

        {/* Preview */}
        <div className="flex items-start justify-center">
          <div className={`w-full max-w-[700px] aspect-[1.414/1] ${selected.bg} ${selected.border} border-4 rounded-xl p-8 flex flex-col items-center justify-center text-center relative overflow-hidden`}>
            <div className="absolute inset-4 border border-border/50 rounded-lg pointer-events-none" />
            <Award className="h-12 w-12 text-accent mb-4" />
            <h3 className="font-heading text-2xl font-bold text-foreground mb-1">Certificate of Completion</h3>
            <p className="text-sm text-muted-foreground mb-6">This certifies that</p>

            {fields.studentName && (
              <p className="font-heading text-xl font-bold text-primary mb-2 border-b-2 border-primary/30 pb-1 px-8">
                John Doe
              </p>
            )}

            <p className="text-sm text-muted-foreground my-3">has successfully completed the course</p>

            {fields.courseTitle && (
              <p className="font-heading text-lg font-semibold text-foreground mb-4">
                "Advanced Industrial Weaving"
              </p>
            )}

            {fields.completionDate && (
              <p className="text-sm text-muted-foreground mb-6">
                Completed on: <span className="font-medium">March 25, 2026</span>
              </p>
            )}

            <div className="flex items-end gap-12 mt-auto">
              {fields.instructorSignature && (
                <div className="text-center">
                  <div className="w-32 border-b border-foreground/30 mb-1" />
                  <p className="text-xs text-muted-foreground">Instructor Signature</p>
                </div>
              )}
              {fields.certificateId && (
                <div className="text-center">
                  <p className="text-xs font-mono text-muted-foreground">CERT-2026-0001</p>
                  <p className="text-[10px] text-muted-foreground">Certificate ID</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminCertificates;
