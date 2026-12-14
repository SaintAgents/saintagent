import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { setWatching, watchKey } from '@/components/watch/watchItems';
import { loadWatchState } from '@/components/watch/loadWatchState';

export default function WatchButton({ user, item }) {
  const client = useQueryClient();
  const key = watchKey(user.id);
  const query = useQuery({ queryKey: [...key, 'item', item.item_type, item.record_id], staleTime: 30000, retry: false, queryFn: () => loadWatchState(user.id, item.item_type, item.record_id) });
  const mutation = useMutation({ mutationFn: desired => setWatching(user.id, item, desired), onSuccess: async (_, desired) => {
    client.setQueryData([...key, 'item', item.item_type, item.record_id], desired);
    await client.invalidateQueries({ queryKey: key, predicate: query => query.queryKey[2] !== 'item' });
    toast.success(desired ? 'Added to Watchlist' : 'Removed from Watchlist');
  }, onError: () => toast.error('Could not update your Watchlist. Please try again.') });
  const watching = query.data === true;
  return <Button type="button" size="sm" variant={watching ? 'secondary' : 'outline'} aria-pressed={watching} disabled={query.isPending || query.isFetching || mutation.isPending} onClick={() => query.isError ? query.refetch() : mutation.mutate(!watching)}>
    {watching ? <EyeOff /> : <Eye />}{query.isPending ? 'Checking Watch…' : mutation.isPending ? 'Updating…' : query.isError ? 'Retry Watch check' : watching ? 'Watching' : 'Watch'}
  </Button>;
}