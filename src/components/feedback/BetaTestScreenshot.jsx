import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';

export default function BetaTestScreenshot({ uri }) {
  const image = useQuery({
    queryKey: ['beta-test-screenshot', uri], enabled: !!uri, retry: false, staleTime: 240000, gcTime: 0,
    queryFn: () => base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri }),
  });
  if (!uri) return null;
  if (image.isPending) return <p role="status" className="text-sm">Loading screenshot…</p>;
  if (image.isError) return <Button type="button" variant="outline" size="sm" onClick={() => image.refetch()}>Retry screenshot</Button>;
  return <a href={image.data.signed_url} target="_blank" rel="noopener noreferrer" className="inline-block max-w-full">
    <img src={image.data.signed_url} alt="Beta test screenshot (opens full size)" className="max-h-48 max-w-full object-contain" />
  </a>;
}