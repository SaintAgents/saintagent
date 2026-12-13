import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { memberTarget, safePath } from '@/components/live/activity';
import { memberSearchPath } from '@/components/search/useMemberSearch';

export default function LiveMemberEventAction({ event, close }) {
  const path = safePath(event.action_path) || '';
  const directoryId = /^\/profile\?directoryMember=([a-f0-9]{24})$/i.exec(path)?.[1];
  const publicId = /^\/(?:v|member)\/([a-f0-9]{24}|\d{1,16})\/?$/i.exec(path)?.[1];
  const accountId = memberTarget(event);
  const id = directoryId || publicId || (/^[a-f0-9]{24}$/i.test(accountId || '') ? accountId : null);
  const profile = useQuery({
    queryKey: [directoryId ? 'directory-member' : 'public-contact', id],
    enabled: !!id,
    retry: false,
    staleTime: 30_000,
    queryFn: async () => (directoryId
      ? await base44.functions.invoke('searchMembers', { memberId: id })
      : await base44.functions.invoke('getContactCard', { id })).data,
  });
  const destination = directoryId ? memberSearchPath({ id }) : `/member/${id}`;
  if (id && profile.isPending) return <p role="status" className="text-sm">Checking profile availability…</p>;
  if (profile.data) return <Button asChild variant="outline">
    <Link to={destination} onClick={close}>View profile <ArrowRight aria-hidden="true" /></Link>
  </Button>;
  const status = profile.error?.status || profile.error?.response?.status;
  const failed = profile.isError && ![400, 404].includes(status);
  return <div className="space-y-2">
    <p className="text-sm text-muted-foreground">{failed ? 'Couldn’t check this profile.' : id ? 'This member’s profile isn’t available to view.' : 'This announcement doesn’t link to a specific profile.'}</p>
    <div className="flex flex-wrap gap-2">
      {failed && <Button variant="outline" disabled={profile.isFetching} onClick={() => profile.refetch()}>Retry</Button>}
      <Button asChild variant="outline"><Link to="/Profiles" onClick={close}>Browse community profiles <ArrowRight aria-hidden="true" /></Link></Button>
    </div>
  </div>;
}