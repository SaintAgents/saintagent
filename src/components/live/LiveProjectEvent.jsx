import React, { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';

export default function LiveProjectEvent({ sourceKey, close }) {
  const { user } = useAuth();
  const closeRef = useRef(close);
  closeRef.current = close;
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
      return project ? { record: project } : null;
    },
  });
  const record = target.data?.record;
  useEffect(() => {
    if (!record || target.isFetching) return;
    closeRef.current();
    document.dispatchEvent(new CustomEvent('openProjectDetail', { detail: { project: record } }));
  }, [record, target.isFetching]);
  if (target.isFetching) return <p role="status" className="text-sm">Finding the related record…</p>;
  if (target.isError) return <p role="alert" className="text-sm">Couldn’t open the related record. <Button variant="outline" size="sm" onClick={() => target.refetch()}>Retry</Button></p>;
  if (target.data?.milestone) return <div className="border-t pt-3"><h3 className="font-semibold">{target.data.milestone}</h3><p className="text-sm">{target.data.project} · Completed</p></div>;
  return null;
}