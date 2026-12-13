import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';

export default function LiveProjectEvent({ sourceKey, close }) {
  const { user } = useAuth();
  const target = useQuery({
    queryKey: ['live-project-destination', user?.id, sourceKey],
    enabled: !!user?.id,
    retry: false,
    gcTime: 0,
    queryFn: async () => {
      const { data } = await base44.functions.invoke('announceProjectActivity', { kind: 'resolve', source_key: sourceKey });
      const destination = data.destination;
      if (!destination?.project_id) return destination;
      const [project] = await base44.entities.Project.filter({ id: destination.project_id }, '-created_date', 1);
      return project ? { ...destination, record: project } : null;
    },
  });
  const { record, milestone, project } = target.data || {};
  if (target.isPending || target.isFetching) return <p role="status" className="text-sm">Finding the related project…</p>;
  if (target.isError) return <p role="alert" className="text-sm">Couldn’t load the related project. <Button variant="outline" size="sm" onClick={() => target.refetch()}>Retry</Button></p>;
  if (!record) return <div className="space-y-2">
    <p className="text-sm text-muted-foreground">The project behind this announcement isn’t available to you.</p>
    <Button asChild variant="outline"><Link to="/Projects" onClick={close}>Browse projects <ArrowRight aria-hidden="true" /></Link></Button>
  </div>;
  return <div className="space-y-2">
    {milestone && <div><h3 className="font-semibold">{milestone}</h3><p className="text-sm">{project} · Completed</p></div>}
    <Button variant="outline" onClick={() => {
      close();
      document.dispatchEvent(new CustomEvent('openProjectDetail', { detail: { project: record } }));
    }}>View project details <ArrowRight aria-hidden="true" /></Button>
  </div>;
}