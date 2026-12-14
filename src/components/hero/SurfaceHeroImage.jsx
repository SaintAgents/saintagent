import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

export default function SurfaceHeroImage({ item, ...props }) {
  const { data } = useQuery({
    queryKey: ['surface-hero-image', item.file_uri],
    enabled: Boolean(item.file_uri),
    staleTime: 4 * 60 * 1000,
    retry: false,
    queryFn: async () => (await base44.integrations.Core.CreateFileSignedUrl({ file_uri: item.file_uri })).signed_url,
  });
  const src = item.file_uri ? data : item.url;
  return src ? <img {...props} src={src} alt="" /> : null;
}