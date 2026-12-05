import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download, ShieldCheck } from 'lucide-react';
import ContactCardDetails from '@/components/publicprofile/ContactCardDetails';
import { base44 } from '@/api/base44Client';
import { buildVCard } from '@/components/profile/ProfileQRCode';
import PublicProfileState from '@/components/publicprofile/PublicProfileState';
import SharePublicProfile from '@/components/publicprofile/SharePublicProfile';
import { Button } from '@/components/ui/button';
import { contactPath, contactShareUrl, downloadBlob, memberProfilePath, treePath } from '@/components/publicprofile/publicLinks';
import CopyProfileLink from '@/components/publicprofile/CopyProfileLink';

export default function VCardLanding() {
  const { saNumber } = useParams();
  const legacy = useLocation().pathname.toLowerCase().startsWith('/vcard/');
  const query = useQuery({ queryKey: ['public-contact', saNumber], enabled: !legacy, retry: false,
    queryFn: async () => (await base44.functions.invoke('getContactCard', { id: saNumber })).data,
  });
  if (legacy) return <Navigate replace to={contactPath(saNumber)} />;
  const profile = query.data;
  if (!profile) return <PublicProfileState label="Contact card" loading={query.isPending} missing={[400, 404].includes(query.error?.status || query.error?.response?.status)} />;
  if (profile.contact_id && saNumber !== profile.contact_id) return <Navigate replace to={contactPath(profile.contact_id)} />;
  const name = profile.display_name || 'SaintAgent member';
  const contactUrl = contactShareUrl(profile.contact_id);
  const save = () => downloadBlob(new Blob([buildVCard(profile)], { type: 'text/vcard;charset=utf-8' }), `${name.replace(/[^\p{L}\p{N}]+/gu, '_')}.vcf`);
  return <main className="min-h-screen bg-background px-4 py-10 text-foreground"><article className="mx-auto max-w-sm space-y-5 rounded-2xl border bg-card p-6 text-card-foreground shadow-sm">
    <header className="space-y-2 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">SaintAgent · Digital Contact Card</p>
      <Link to={memberProfilePath(profile.contact_id)} aria-label={`View ${name}’s profile`} title="View profile" className="mx-auto block size-24 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
        {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="size-full rounded-full object-cover" /> : <span aria-hidden="true" className="grid size-full place-items-center rounded-full bg-muted text-3xl font-bold">{name[0]}</span>}
      </Link>
      {profile.card_scan_url ? <img src={profile.card_scan_url} alt={`Scanned business card for ${name}`} className="mx-auto max-h-[60dvh] w-full object-contain" /> : profile.digital_art_url && <img src={profile.digital_art_url} alt="Digital contact card emblem" className="mx-auto aspect-square w-36 rounded-lg object-contain" />}
      <h1 className="break-words text-2xl font-bold">{name}</h1>
      <div className="flex flex-wrap justify-center gap-3 text-sm text-muted-foreground">
        {profile.sa_number && <span>SA#{profile.sa_number}</span>}
        {profile.trust_score != null && <span className="inline-flex items-center gap-1"><ShieldCheck size={15} /> {profile.trust_score}/100 Trust</span>}
      </div>
    </header>
    <ContactCardDetails profile={profile} />
    {profile.bio && <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{profile.bio}</p>}
    <Button className="w-full" onClick={save}><Download />Save to Contacts</Button>
    {profile.tree_id && <Link to={treePath(profile.tree_id)} className="block text-center underline">View LinkTree</Link>}
    <CopyProfileLink key={profile.contact_id} memberId={profile.contact_id} />
    <SharePublicProfile key={contactUrl} url={contactUrl} label="Digital Contact Card" initialOpen />
  </article></main>;
}