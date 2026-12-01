import { useId, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { commandDate } from '@/components/commandcenter/useCommandOverview';

const noDate = field => ({ $or: [{ [field]: { $exists: false } }, { [field]: { $in: [null, ''] } }] });
const shortcuts = {
  most: { label: 'Top 10 most contacted', detail: 'Ranked by the CRM’s recorded email count.', filter: { email_outreach_count: { $gt: 0 } }, sort: '-email_outreach_count', limit: 10, empty: 'No contacts have a recorded email count yet.', metric: c => `${c.email_outreach_count} recorded emails` },
  never: { label: 'Top 20 never contacted', detail: 'Oldest contacts with no recorded contact date or email activity first.', filter: { $and: [noDate('last_contact_date'), noDate('last_email_date'), { $or: [{ email_outreach_count: { $exists: false } }, { email_outreach_count: { $in: [null, 0] } }] }] }, sort: 'created_date', limit: 20, empty: 'No contacts without recorded outreach.', metric: () => 'No recorded contact' },
  oldest: { label: '20 longest since contact', detail: 'Previously contacted people, ordered by the oldest recorded contact date.', filter: { last_contact_date: { $gte: '0001-01-01' } }, sort: 'last_contact_date', limit: 20, empty: 'No contacts have a recorded contact date yet.', metric: c => `Last contact: ${commandDate(c.last_contact_date)}` },
};

export default function CommandContactQueries() {
  const { user } = useAuth();
  const [selected, setSelected] = useState(null);
  const resultsId = useId();
  const shortcut = shortcuts[selected];
  const query = useQuery({
    queryKey: ['command-contact-shortcuts', user?.id, user?.email, selected],
    enabled: Boolean(user?.email && shortcut),
    retry: false,
    queryFn: async () => (await base44.entities.Contact.filter(
      { owner_id: user.email, ...shortcut.filter }, { sort: shortcut.sort, limit: shortcut.limit },
    )).items,
  });

  return <>
    <div className="cc-actions my-2" role="group" aria-label="CRM contact shortcuts">
      {Object.entries(shortcuts).map(([id, item]) => <button key={id} type="button" className="cc-control" aria-pressed={selected === id} aria-controls={resultsId} disabled={!user?.email} onClick={() => selected === id ? query.refetch({ cancelRefetch: false }) : setSelected(id)}>{item.label}</button>)}
    </div>
    <div id={resultsId} aria-busy={Boolean(shortcut && query.isFetching)}>
      {shortcut && <>
        <p><small>{shortcut.detail}</small></p>
        {query.isFetching ? <p role="status" className="cc-loading">Looking up contacts…</p>
          : query.isError ? <p role="alert">Couldn’t load contacts. Select the shortcut again to retry.</p>
          : !query.data?.length ? <p role="status">{shortcut.empty}</p>
          : <><p role="status">{query.data.length} contacts</p><ul aria-label={shortcut.label}>
            {query.data.map(contact => <li key={contact.id}><span>{contact.name}{contact.company && <small> · {contact.company}</small>}</span><small>{shortcut.metric(contact)}</small></li>)}
          </ul></>}
      </>}
    </div>
  </>;
}