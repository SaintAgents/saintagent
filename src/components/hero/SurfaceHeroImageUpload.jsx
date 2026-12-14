import { useRef } from 'react';
import { Upload } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

const accepted = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

export default function SurfaceHeroImageUpload({ full, uploading, setUploading, add, notice }) {
  const input = useRef(null);
  async function upload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || full || uploading) return;
    if (!accepted.includes(file.type) || file.size > 10 * 1024 * 1024) {
      notice('Choose a JPEG, PNG, WebP, GIF, or AVIF image up to 10 MB.');
      return;
    }
    setUploading(true);
    notice('');
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      if (!file_uri) throw new Error('Missing image reference');
      add({ file_uri, label: file.name }, false, 'image');
    } catch {
      notice('Could not upload this image. Please try again.');
    } finally {
      setUploading(false);
    }
  }
  return <div className="flex flex-wrap items-center gap-2">
    <input ref={input} type="file" accept={accepted.join(',')} hidden onChange={upload} />
    <Button type="button" size="sm" variant="outline" disabled={full || uploading} onClick={() => input.current?.click()}>
      <Upload aria-hidden="true" />{uploading ? 'Uploading image…' : 'Upload image'}
    </Button>
    {uploading && <span role="status" className="text-sm">Uploading image…</span>}
    {full && <span className="text-sm">Remove an image to upload another.</span>}
  </div>;
}