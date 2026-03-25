import { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Upload, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface MediaUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  accept?: string;
  label?: string;
  aspectRatio?: string;
}

const MediaUploader = ({ value, onChange, accept = 'image/*', label = 'Upload Image', aspectRatio }: MediaUploaderProps) => {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from('media').upload(path, file);
    if (error) {
      toast.error('Upload failed: ' + error.message);
      setUploading(false);
      return;
    }
    const { data: urlData } = supabase.storage.from('media').getPublicUrl(path);
    onChange(urlData.publicUrl);
    setUploading(false);
    toast.success('Uploaded!');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) upload(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload(file);
  };

  if (value) {
    return (
      <div className="relative rounded-lg overflow-hidden border bg-muted/20">
        {accept.startsWith('image') ? (
          <img src={value} alt="Preview" className="w-full object-cover" style={{ aspectRatio: aspectRatio || '16/9' }} />
        ) : (
          <div className="p-4 text-sm text-muted-foreground truncate">{value}</div>
        )}
        <Button
          type="button"
          variant="destructive"
          size="icon"
          className="absolute top-2 right-2 h-7 w-7"
          onClick={() => onChange('')}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
        dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
      }`}
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={handleChange} />
      {uploading ? (
        <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-muted-foreground" />
      ) : (
        <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
      )}
      <p className="text-sm font-medium text-muted-foreground">{uploading ? 'Uploading...' : label}</p>
      <p className="text-xs text-muted-foreground mt-1">Drag & drop or click to browse</p>
    </div>
  );
};

export default MediaUploader;
