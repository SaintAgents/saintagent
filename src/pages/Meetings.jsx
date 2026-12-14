import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Check, Plus, Users, Video, MapPin, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO, isAfter } from "date-fns";

import QuickCreateModal from '@/components/hud/QuickCreateModal';
import BookingRequestModal from '@/components/meetings/BookingRequestModal';
import MeetingCard from '@/components/hud/MeetingCard';
import RescheduleDialog from '@/components/meetings/RescheduleDialog';
import HelpHint from '@/components/hud/HelpHint';
import BackButton from '@/components/hud/BackButton';
import ForwardButton from '@/components/hud/ForwardButton';
import { HeroGalleryTrigger } from '@/components/hud/HeroGalleryViewer';

export default function Meetings() {
  const [tab, setTab] = useState('upcoming');
  const [params] = useSearchParams();
  const meetingId = params.get('meeting');
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [rescheduleMeeting, setRescheduleMeeting] = useState(null);
  const [bookingRequestOpen, setBookingRequestOpen] = useState(false);
  const [creatingZoom, setCreatingZoom] = useState(null);
  const queryClient = useQueryClient();

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: allMeetings = [], isLoading } = useQuery({
    queryKey: ['meetings'],
    queryFn: () => base44.entities.Meeting.list('-scheduled_time', 100),
    enabled: !meetingId,
    staleTime: 60000,
  });

  const linkedMeeting = useQuery({
    queryKey: ['meetings', 'detail', currentUser?.id, meetingId],
    queryFn: async () => {
      const member = { $in:[currentUser.email,currentUser.id].filter(Boolean) };
      return (await base44.entities.Meeting.filter({ id:meetingId, $or:[{ host_id:member },{ guest_id:member },{ rsvp_yes:member }] }, '-scheduled_time', 1))[0] ?? null;
    },
    enabled: !!meetingId && !!currentUser?.id,
  });
  // Filter to only meetings where the current user is host or guest
  const meetings = allMeetings.filter(m =>
    m.host_id === currentUser?.email || m.guest_id === currentUser?.email ||
    m.invited_ids?.includes(currentUser?.email) ||
    m.rsvp_yes?.includes(currentUser?.email)
  );

  // Fetch circle events for integration
  const { data: circleEvents = [] } = useQuery({
    queryKey: ['circleEvents'],
    queryFn: () => base44.entities.Event.list('-start_time', 100)
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Meeting.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meetings'] })
  });

  // Filter upcoming circle events the user is attending or hosting
  const myCircleEvents = (circleEvents || []).filter(e => {
    if (!e.start_time) return false;
    try {
      return isAfter(parseISO(e.start_time), new Date()) &&
        (e.host_id === currentUser?.email || e.attendee_ids?.includes(currentUser?.email));
    } catch {
      return false;
    }
  });

  const pending = meetings.filter(m => m.status === 'pending');
  const scheduled = meetings.filter(m => m.status === 'scheduled' || m.status === 'accepted');
  const completed = meetings.filter(m => m.status === 'completed');

  const filteredMeetings = 
    tab === 'pending' ? pending :
    tab === 'upcoming' ? scheduled :
    tab === 'completed' ? completed : meetings;

  const handleAction = async (action, meeting) => {
    switch (action) {
      case 'accept':
        updateMutation.mutate({ id: meeting.id, data: { status: 'scheduled' } });
        break;
      case 'decline':
        updateMutation.mutate({ id: meeting.id, data: { status: 'declined' } });
        break;
      case 'confirm':
        updateMutation.mutate({ id: meeting.id, data: { status: 'completed', guest_confirmed: true, ggg_earned: 25 } });
        break;
      case 'reschedule':
        setRescheduleMeeting(meeting);
        break;
      case 'join':
        if (meeting.online_link) {
          window.open(meeting.online_link, '_blank');
        } else {
          // Auto-create Zoom meeting
          setCreatingZoom(meeting.id);
          try {
            const res = await base44.functions.invoke('zoomMeeting', {
              action: 'create',
              meetingDetails: {
                topic: meeting.title || 'Saint Agents Meeting',
                start_time: meeting.scheduled_time || undefined,
                duration: meeting.duration_minutes || 30,
              },
              sendEmails: true,
              hostEmail: meeting.host_id,
              hostName: meeting.host_name,
              guestEmail: meeting.guest_id,
              guestName: meeting.guest_name,
            });
            const zoom = res.data;
            if (zoom?.success && zoom.meeting?.join_url) {
              await base44.entities.Meeting.update(meeting.id, {
                online_link: zoom.meeting.join_url,
                zoom_meeting_id: String(zoom.meeting.id),
              });
              queryClient.invalidateQueries({ queryKey: ['meetings'] });
              toast.success('Zoom meeting created!');
              window.open(zoom.meeting.join_url, '_blank');
            } else {
              toast.error('Failed to create Zoom meeting');
            }
          } catch (err) {
            console.error('Zoom create error:', err);
            toast.error('Failed to create Zoom: ' + (err.message || 'Unknown error'));
          } finally {
            setCreatingZoom(null);
          }
        }
        break;
    }
  };

  const handleCreate = async (type, data) => {
    if (type !== 'meeting' || !currentUser) return;
    await base44.entities.Meeting.create({
      title: data.title || 'Meeting',
      host_id: currentUser.email,
      guest_id: data.recipient,
      host_name: currentUser.full_name,
      guest_name: data.recipient,
      meeting_type: data.type || 'casual',
      status: 'pending'
    });
    queryClient.invalidateQueries({ queryKey: ['meetings'] });
    setQuickCreateOpen(false);
  };

  const HERO_IMAGE = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/c1538f946_meets.jpg";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 dark:bg-transparent dark:bg-none dark:from-transparent dark:via-transparent dark:to-transparent relative">
      {/* Hero Section */}
      <div className="page-hero relative h-64 md:h-72 overflow-hidden">
        <img 
          src={HERO_IMAGE}
          alt="Synchronicity Engine"
          className="hero-image w-full h-full object-cover object-center"
          data-no-filter="true"
        />
        <div className="hero-gradient absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-slate-50 dark:to-[#050505]" style={{ opacity: '0.50' }} />
        <HeroGalleryTrigger startIndex={5} className="absolute bottom-4 left-4 text-white/80 !p-1 [&_svg]:w-3 [&_svg]:h-3 z-10" />
        <div className="absolute inset-0 flex items-center justify-center hero-content">
          <div className="text-center">
            <div className="flex items-center justify-center gap-3 mb-2">
              <BackButton className="text-white/80 hover:text-white bg-black/30 hover:bg-black/40 rounded-lg" />
              <h1 className="text-3xl md:text-4xl font-bold text-white drop-shadow-[0_0_30px_rgba(16,185,129,0.5)] tracking-wide"
                  style={{ fontFamily: 'serif', textShadow: '0 0 40px rgba(16,185,129,0.6), 0 2px 4px rgba(0,0,0,0.8)' }}>
                Meetings
              </h1>
              <ForwardButton currentPage="Meetings" className="text-white/80 hover:text-white bg-black/30 hover:bg-black/40 rounded-lg" />
            </div>
            <div className="p-4 rounded-2xl bg-black/[0.04] backdrop-blur-sm border border-white/20 mt-4">
              <p className="text-emerald-200/[0.92] text-base tracking-wider drop-shadow-lg">
                Schedule, Attend & Verify Meetings to Earn GGG
              </p>
              <div className="flex items-center justify-center gap-2 mt-4">
                <Button size="sm" className="rounded-xl bg-violet-600 hover:bg-violet-700 gap-2" onClick={() => setBookingRequestOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Request Meeting
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 -mt-6 relative z-[5]">

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-100">
                <Clock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-900">{pending.length}</p>
                <p className="text-sm text-amber-600">Pending</p>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <Calendar className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-900">{scheduled.length}</p>
                <p className="text-sm text-blue-600">Upcoming</p>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100">
                <Check className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-emerald-900">{completed.length}</p>
                <p className="text-sm text-emerald-600">Completed</p>
              </div>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-violet-50 border border-violet-100">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-violet-100">
                <Users className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-violet-900">{myCircleEvents.length}</p>
                <p className="text-sm text-violet-600">Circle Events</p>
              </div>
            </div>
          </div>
        </div>

        {meetingId ? <div className="space-y-3">
          <Link to="/Meetings" className="text-sm underline">Back to all meetings</Link>
          {linkedMeeting.data ? <MeetingCard meeting={linkedMeeting.data} currentUserId={[linkedMeeting.data.host_id, linkedMeeting.data.guest_id].includes(currentUser?.id) ? currentUser.id : currentUser?.email} onAction={handleAction} isCreatingZoom={creatingZoom === meetingId} /> : <p role="status">{linkedMeeting.isPending ? 'Opening meeting…' : linkedMeeting.isError ? 'Couldn’t load this meeting.' : 'This meeting is no longer available.'}</p>}
          {linkedMeeting.isError && <Button variant="outline" onClick={() => linkedMeeting.refetch()}>Retry</Button>}
        </div> : <>
        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="mb-6">
          <TabsList className="w-full grid grid-cols-4 h-11 bg-white rounded-xl border">
            <TabsTrigger value="pending" className="rounded-lg">
              Pending ({pending.length})
            </TabsTrigger>
            <TabsTrigger value="upcoming" className="rounded-lg">
              Upcoming ({scheduled.length})
            </TabsTrigger>
            <TabsTrigger value="events" className="rounded-lg">
              Circle Events ({myCircleEvents.length})
            </TabsTrigger>
            <TabsTrigger value="completed" className="rounded-lg">
              Completed ({completed.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Meetings List */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-white rounded-xl animate-pulse" />
            ))}
          </div>
        ) : tab === 'events' ? (
          // Circle Events Tab
          myCircleEvents.length === 0 ? (
            <div className="text-center py-16">
              <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">No upcoming circle events</h3>
              <p className="text-slate-500 mb-6">RSVP to events in your circles to see them here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {myCircleEvents.map(event => {
                const isHost = event.host_id === currentUser?.email;
                const categoryColors = {
                  meditation: 'bg-purple-100 text-purple-700',
                  workshop: 'bg-blue-100 text-blue-700',
                  meetup: 'bg-emerald-100 text-emerald-700',
                  ceremony: 'bg-amber-100 text-amber-700',
                  discussion: 'bg-cyan-100 text-cyan-700',
                  training: 'bg-rose-100 text-rose-700',
                  celebration: 'bg-pink-100 text-pink-700',
                  other: 'bg-slate-100 text-slate-700'
                };
                return (
                  <div key={event.id} className="bg-white rounded-xl border overflow-hidden hover:shadow-md transition-all">
                    <div className="flex">
                      <div className="w-24 bg-gradient-to-br from-violet-500 to-indigo-600 text-white p-4 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold">{format(parseISO(event.start_time), 'd')}</span>
                        <span className="text-sm">{format(parseISO(event.start_time), 'MMM')}</span>
                        <span className="text-xs opacity-80">{format(parseISO(event.start_time), 'EEE')}</span>
                      </div>
                      <div className="flex-1 p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge className={cn("text-xs", categoryColors[event.category] || categoryColors.other)}>
                                {event.category}
                              </Badge>
                              <Badge variant="outline" className="text-xs gap-1">
                                {event.event_type === 'online' ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                                {event.event_type}
                              </Badge>
                              {isHost && <Badge className="bg-amber-100 text-amber-700 text-xs">Hosting</Badge>}
                            </div>
                            <h3 className="font-semibold text-slate-900">{event.title}</h3>
                            <p className="text-sm text-slate-500 line-clamp-1 mt-1">{event.description}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 mt-3 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {format(parseISO(event.start_time), 'h:mm a')}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {event.attendee_count || 0} attending
                          </span>
                        </div>
                        {event.online_link && (
                          <div className="mt-3">
                            <Button variant="outline" size="sm" asChild className="gap-1">
                              <a href={event.online_link} target="_blank" rel="noopener noreferrer">
                                <Video className="w-3 h-3" />
                                Join Call
                              </a>
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredMeetings.length === 0 ? (
          <div className="text-center py-16">
            <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No meetings yet</h3>
            <p className="text-slate-500 mb-6">Start connecting with matches to schedule meetings</p>
            <Button className="rounded-xl bg-violet-600 hover:bg-violet-700">
              Find Matches
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredMeetings.map(meeting => (
              <MeetingCard 
                key={meeting.id} 
                meeting={meeting} 
                currentUserId={currentUser?.email}
                onAction={handleAction}
                isCreatingZoom={creatingZoom === meeting.id}
              />
            ))}
          </div>
        )}
        </>}
      </div>
      <QuickCreateModal 
        open={quickCreateOpen}
        initialType="meeting"
        onClose={() => setQuickCreateOpen(false)}
        onCreate={handleCreate}
      />

      <RescheduleDialog 
        open={!!rescheduleMeeting} 
        meeting={rescheduleMeeting}
        onClose={() => setRescheduleMeeting(null)}
        onSave={(iso) => {
          updateMutation.mutate({ id: rescheduleMeeting.id, data: { scheduled_time: iso, status: 'scheduled' } });
          setRescheduleMeeting(null);
        }}
      />

      <BookingRequestModal
        open={bookingRequestOpen}
        onClose={() => setBookingRequestOpen(false)}
      />
    </div>
  );
}