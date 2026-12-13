import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Circle, Video, Users, Coffee, Moon } from "lucide-react";

const STATUS_CONFIG = {
  online: { label: 'Online', color: 'bg-emerald-500', icon: Circle },
  away: { label: 'Away', color: 'bg-amber-500', icon: Coffee },
  busy: { label: 'Busy', color: 'bg-rose-500', icon: Moon },
  live_streaming: { label: 'Live', color: 'bg-red-500 animate-pulse', icon: Video },
  in_meeting: { label: 'In Meeting', color: 'bg-blue-500', icon: Users },
  offline: { label: 'Offline', color: 'bg-slate-400', icon: Circle }
};

export default function LiveStatusIndicator({ userId, showDropdown = false, size = 'sm' }) {
  const queryClient = useQueryClient();

  const { data: liveStatus } = useQuery({
    queryKey: ['liveStatus', userId],
    queryFn: async () => {
      try {
        const statuses = await base44.entities.LiveStatus.filter({ user_id: userId }, '-updated_date', 1);
        return statuses?.[0];
      } catch (err) {
        console.warn('LiveStatus fetch error:', err?.message);
        return null;
      }
    },
    enabled: !!userId,
    refetchInterval: 120000, // Poll every 2 min to reduce API calls
    staleTime: 60000,
    retry: false,
  });

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus) => {
      const existing = await base44.entities.LiveStatus.filter({ user_id: currentUser.email }, '-updated_date', 1);
      if (existing?.[0]) {
        return base44.entities.LiveStatus.update(existing[0].id, {
          status: newStatus,
          last_heartbeat: new Date().toISOString()
        });
      } else {
        return base44.entities.LiveStatus.create({
          user_id: currentUser.email,
          status: newStatus,
          last_heartbeat: new Date().toISOString()
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['liveStatus', currentUser?.email] });
    }
  });



  const status = liveStatus?.status || 'offline';
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.offline;
  const Icon = config.icon;

  const sizeClasses = {
    xs: 'w-2 h-2',
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  const dotElement = (
    <span 
      className={cn(
        "rounded-full border-2 border-white",
        config.color,
        sizeClasses[size]
      )}
      title={config.label}
    />
  );

  if (!showDropdown || userId !== currentUser?.email) {
    return dotElement;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="focus:outline-none">
          {dotElement}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-40">
        {Object.entries(STATUS_CONFIG).filter(([key]) => key !== 'live_streaming' && key !== 'in_meeting').map(([key, cfg]) => {
          const StatusIcon = cfg.icon;
          return (
            <DropdownMenuItem 
              key={key}
              onClick={() => updateStatusMutation.mutate(key)}
              className="gap-2"
            >
              <span className={cn("w-2.5 h-2.5 rounded-full", cfg.color)} />
              {cfg.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}