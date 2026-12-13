import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import PublicProfileState from '@/components/publicprofile/PublicProfileState';

export default function PublicMemberProfile({ memberId: legacyId, directory = false }) {
  const { memberId = legacyId } = useParams();
  const query = useQuery({
    queryKey: [directory ? 'directory-member' : 'public-contact', memberId], retry: false,
    queryFn: async () => (directory
      ? await base44.functions.invoke('searchMembers', { memberId })
      : await base44.functions.invoke('getContactCard', { id: memberId })).data,
  });
  const status = query.error?.status || query.error?.response?.status;
  const profile = query.data;
  if (!profile) {
    if (query.isError && ![400, 404].includes(status)) return <div className="mx-auto max-w-2xl space-y-3 p-6" role="alert">
      <p>Could not load this profile.</p><Button variant="outline" disabled={query.isFetching} onClick={() => query.refetch()}>Retry</Button>
    </div>;
    return <PublicProfileState label="Member profile" loading={query.isPending} missing={[400, 404].includes(status)} />;
  }
  const name = profile.display_name || profile.handle || 'SaintAgent member';
  return <div data-dark-contrast className="mx-auto max-w-2xl space-y-4 px-4 py-6">
    <Link to="/Profiles" className="inline-flex items-center gap-2 text-sm underline"><ArrowLeft size={16} />People</Link>
    <section className="space-y-5 rounded-2xl border bg-card p-6 text-card-foreground">
      <header className="flex flex-wrap items-center gap-4">
        <Avatar className="size-20"><AvatarImage src={profile.avatar_url} alt="" /><AvatarFallback>{name[0]}</AvatarFallback></Avatar>
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold">{name}</h1>
          {profile.handle && <p className="break-words text-muted-foreground">@{profile.handle}</p>}
          {profile.sa_number && <p className="text-sm text-muted-foreground">SA#{profile.sa_number}</p>}
        </div>
      </header>
      {profile.location && <p className="flex items-center gap-2 text-sm"><MapPin size={16} className="shrink-0" aria-hidden="true" />{profile.location}</p>}
      {profile.bio && <div className="space-y-2 border-t pt-4"><h2 className="font-semibold">About</h2><p className="whitespace-pre-wrap break-words">{profile.bio}</p></div>}
    </section>
  </div>;
}