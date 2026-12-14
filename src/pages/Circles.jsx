import React, { useState, useEffect } from 'react';
import RecordKeepActions from '@/components/watch/RecordKeepActions';
import { Link, useSearchParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CircleDot, Plus, Users, Search, MessageCircle, Heart, Sparkles, ArrowRight, Globe, Map, List } from "lucide-react";
import CircleManageModal from "@/components/circles/CircleManageModal";
import CreateCircleModal from "@/components/community/CreateCircleModal";
import CircleCover from '@/components/circles/CircleCover';
import CircleChatPanel from "@/components/community/CircleChatPanel";
import GroupDetailPage from "@/components/groups/GroupDetailPage";
import DemoGroupNotice from '@/components/groups/DemoGroupNotice';
import GroupShortcutDetail from '@/components/groups/GroupShortcutDetail';
import BackButton from '@/components/hud/BackButton';
import ForwardButton from '@/components/hud/ForwardButton';
import { HeroGalleryTrigger } from '@/components/hud/HeroGalleryViewer';
import GeoLocationHub from '@/components/geo/GeoLocationHub';

export default function Circles() {
  const [createOpen, setCreateOpen] = useState(false);
  const [manageCircle, setManageCircle] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [chatExpanded, setChatExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tab, setTab] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [searchParams] = useSearchParams();
  const shortcutGroupId = searchParams.get('group');
  const detailId = shortcutGroupId || selectedGroup;
  useEffect(() => {
    if (detailId) window.scrollTo(0, 0);
  }, [detailId]);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map'
  const queryClient = useQueryClient();

  // Check URL for view param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'map') {
      setViewMode('map');
    }
  }, []);

  const { data: user } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: circles = [] } = useQuery({
    queryKey: ['circles'],
    queryFn: () => base44.entities.Circle.list('-created_date', 100)
  });
  const selectedCircle = circles.find((circle) => circle.id === selectedGroup);
  const managedCircle = circles.find((circle) => circle.id === manageCircle);

  const joinMutation = useMutation({
    mutationFn: (circle) => base44.functions.invoke('circleMembership', { id: circle.id, action: 'join' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['circles'] })
  });

  const leaveMutation = useMutation({
    mutationFn: (circle) => base44.functions.invoke('circleMembership', { id: circle.id, action: 'leave' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['circles'] })
  });

  // Filter circles
  const filteredCircles = circles.filter((c) => {
    // Tab filter
    if (tab === 'my_circles' && !c.member_ids?.includes(user?.email)) return false;
    if (tab === 'owned' && c.owner_id !== user?.email) return false;
    if (tab === 'featured' && !c.is_featured) return false;

    // Category filter
    if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;

    // Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!c.name?.toLowerCase().includes(q) &&
      !c.description?.toLowerCase().includes(q) &&
      !c.purpose?.toLowerCase().includes(q) &&
      !c.values?.some((v) => v.toLowerCase().includes(q)) &&
      !c.interests?.some((i) => i.toLowerCase().includes(q))) {
        return false;
      }
    }

    return true;
  });

  // Stats
  const myCirclesCount = circles.filter((c) => c.member_ids?.includes(user?.email)).length;
  const ownedCount = circles.filter((c) => c.owner_id === user?.email).length;

  const categoryColors = {
    spiritual: 'bg-purple-100 text-purple-700',
    creative: 'bg-pink-100 text-pink-700',
    business: 'bg-blue-100 text-blue-700',
    wellness: 'bg-emerald-100 text-emerald-700',
    learning: 'bg-amber-100 text-amber-700',
    social: 'bg-cyan-100 text-cyan-700',
    activism: 'bg-rose-100 text-rose-700',
    other: 'bg-slate-100 text-slate-700'
  };

  if (shortcutGroupId) return <GroupShortcutDetail />;
  if (selectedCircle) return <GroupDetailPage key={selectedCircle.id} circle={selectedCircle} user={user} onBack={() => setSelectedGroup(null)} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 dark:bg-transparent dark:bg-none dark:from-transparent dark:via-transparent dark:to-transparent">
      {/* Hero Section */}
      <div className="page-hero relative overflow-hidden">
        <img 
          src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/b1b050ee8_universal_upscale_0_614a7d7f-41d3-4729-a20d-ae7c619fa3e0_0.jpg"
          alt="Groups & Communities"
          className="w-full h-full object-cover object-center hero-image"
          data-no-filter="true"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-slate-50 dark:to-[#050505]" />
        <HeroGalleryTrigger startIndex={11} className="absolute bottom-4 left-4 text-white/80 !p-1 [&_svg]:w-3 [&_svg]:h-3 z-10" />
        <div className="absolute inset-0 flex items-center justify-center hero-content">
          <div className="text-center px-4">
            <h1 className="text-4xl md:text-5xl font-bold text-white drop-shadow-[0_0_30px_rgba(139,92,246,0.5)] tracking-wide flex items-center justify-center gap-3"
                style={{ fontFamily: 'serif', textShadow: '0 0 40px rgba(139,92,246,0.6), 0 2px 4px rgba(0,0,0,0.8)' }}>
              <Users className="w-10 h-10 text-cyan-300 drop-shadow-lg" />
              Groups & Communities
            </h1>
            <div className="mt-4 px-6 py-4 rounded-2xl backdrop-blur-md bg-white/10 border border-white/20 shadow-lg">
              <p className="text-white/90 text-lg tracking-wider drop-shadow-lg">
                Find your tribe based on shared values and interests
              </p>
            </div>
          </div>
        </div>
        <div className="absolute top-4 left-4">
          <BackButton className="text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-lg" />
        </div>
        <div className="absolute top-4 right-4">
          <ForwardButton currentPage="Circles" className="text-white/80 hover:text-white bg-black/20 hover:bg-black/40 rounded-lg" />
        </div>
      </div>

      <div className="w-full md:max-w-6xl md:mx-auto p-0 md:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          {/* View Toggle */}
          <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className={cn(
                "gap-1.5 rounded-lg",
                viewMode === 'grid' ? "bg-violet-600 text-white hover:bg-violet-700 shadow-sm" : "text-slate-700"
              )}
            >
              <List className="w-4 h-4" />
              Grid
            </Button>
            <Button
              variant={viewMode === 'map' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('map')}
              className={cn(
                "gap-1.5 rounded-lg",
                viewMode === 'map' ? "bg-violet-600 text-white hover:bg-violet-700 shadow-sm" : "text-slate-700"
              )}
            >
              <Globe className="w-4 h-4" />
              Globe
            </Button>
          </div>

          <Button onClick={() => setCreateOpen(true)} className="bg-violet-600 hover:bg-violet-700 dark:bg-violet-600 dark:hover:bg-violet-500 [data-theme='hacker']_&:bg-[#001a00] [data-theme='hacker']_&:border-[#00ff00] [data-theme='hacker']_&:text-[#00ff00] [data-theme='hacker']_&:hover:shadow-[0_0_12px_#00ff00] rounded-xl gap-2">
            <Plus className="w-4 h-4" />
            Create Group
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-white border dark:bg-slate-900/90 dark:border-slate-700 [data-theme='hacker']_&:bg-[#0a0a0a] [data-theme='hacker']_&:border-[#00ff00] [data-theme='hacker']_&:shadow-[0_0_6px_#00ff00]">
            <p className="text-xs text-slate-500 dark:text-slate-400 [data-theme='hacker']_&:text-[#00ff00]">Total Groups</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white [data-theme='hacker']_&:text-[#00ff00]">{circles.length}</p>
          </div>
          <div className="p-4 rounded-xl bg-white border dark:bg-slate-900/90 dark:border-slate-700 [data-theme='hacker']_&:bg-[#0a0a0a] [data-theme='hacker']_&:border-[#00ff00] [data-theme='hacker']_&:shadow-[0_0_6px_#00ff00]">
            <p className="text-xs text-slate-500 dark:text-slate-400 [data-theme='hacker']_&:text-[#00ff00]">My Groups</p>
            <p className="text-2xl font-bold text-violet-600 dark:text-violet-400 [data-theme='hacker']_&:text-[#00ff00]">{myCirclesCount}</p>
          </div>
          <div className="p-4 rounded-xl bg-white border dark:bg-slate-900/90 dark:border-slate-700 [data-theme='hacker']_&:bg-[#0a0a0a] [data-theme='hacker']_&:border-[#00ff00] [data-theme='hacker']_&:shadow-[0_0_6px_#00ff00]">
            <p className="text-xs text-slate-500 dark:text-slate-400 [data-theme='hacker']_&:text-[#00ff00]">I Created</p>
            <p className="text-2xl font-bold text-blue-600 dark:text-cyan-400 [data-theme='hacker']_&:text-[#00ff00]">{ownedCount}</p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-cyan-400 [data-theme='hacker']_&:text-[#00ff00]" />
            <Input
              placeholder="Search by name, values, or interests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 h-12 rounded-xl bg-white dark:bg-slate-900/90 dark:border-slate-700 dark:text-white dark:placeholder:text-slate-400 [data-theme='hacker']_&:bg-[#0a0a0a] [data-theme='hacker']_&:border-[#00ff00] [data-theme='hacker']_&:text-[#00ff00] [data-theme='hacker']_&:placeholder:text-[#006600] [data-theme='dark']_&:shadow-[0_0_10px_rgba(139,92,246,0.15)]" />

          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-40 h-12 rounded-xl dark:bg-slate-900/90 dark:border-slate-700 dark:text-white [data-theme='hacker']_&:bg-[#0a0a0a] [data-theme='hacker']_&:border-[#00ff00] [data-theme='hacker']_&:text-[#00ff00]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent data-group-contrast className="dark:bg-slate-900 dark:border-slate-700 [data-theme='hacker']_&:bg-[#0a0a0a] [data-theme='hacker']_&:border-[#00ff00]">
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="spiritual">Spiritual</SelectItem>
              <SelectItem value="creative">Creative</SelectItem>
              <SelectItem value="business">Business</SelectItem>
              <SelectItem value="wellness">Wellness</SelectItem>
              <SelectItem value="learning">Learning</SelectItem>
              <SelectItem value="social">Social</SelectItem>
              <SelectItem value="activism">Activism</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tabs - only show in grid mode */}
        {viewMode === 'grid' && (
          <Tabs value={tab} onValueChange={setTab} className="mb-6">
            <TabsList className="h-12 bg-white rounded-xl border dark:bg-slate-900/90 dark:border-slate-700 [data-theme='hacker']_&:bg-[#0a0a0a] [data-theme='hacker']_&:border-[#00ff00]">
              <TabsTrigger value="all" className="rounded-lg dark:text-slate-300 dark:data-[state=active]:bg-violet-600 dark:data-[state=active]:text-white [data-theme='hacker']_&:text-[#00ff00] [data-theme='hacker']_&:data-[state=active]:bg-[#001a00] [data-theme='hacker']_&:data-[state=active]:shadow-[0_0_8px_#00ff00]">All Groups</TabsTrigger>
              <TabsTrigger value="my_circles" className="rounded-lg dark:text-slate-300 dark:data-[state=active]:bg-violet-600 dark:data-[state=active]:text-white [data-theme='hacker']_&:text-[#00ff00] [data-theme='hacker']_&:data-[state=active]:bg-[#001a00] [data-theme='hacker']_&:data-[state=active]:shadow-[0_0_8px_#00ff00]">My Groups</TabsTrigger>
              <TabsTrigger value="owned" className="rounded-lg dark:text-slate-300 dark:data-[state=active]:bg-violet-600 dark:data-[state=active]:text-white [data-theme='hacker']_&:text-[#00ff00] [data-theme='hacker']_&:data-[state=active]:bg-[#001a00] [data-theme='hacker']_&:data-[state=active]:shadow-[0_0_8px_#00ff00]">I Created</TabsTrigger>
              <TabsTrigger value="featured" className="rounded-lg dark:text-slate-300 dark:data-[state=active]:bg-violet-600 dark:data-[state=active]:text-white [data-theme='hacker']_&:text-[#00ff00] [data-theme='hacker']_&:data-[state=active]:bg-[#001a00] [data-theme='hacker']_&:data-[state=active]:shadow-[0_0_8px_#00ff00]">Featured</TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        {/* Globe/Map View */}
        {viewMode === 'map' && (
          <div className="mb-6">
            <GeoLocationHub
              circles={filteredCircles}
              onCircleClick={(circle) => setSelectedGroup(circle.id)}
            />
          </div>
        )}

        {/* Circles Grid - only show in grid mode */}
        {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCircles.map((circle) => {
            const isMember = circle.member_ids?.includes(user?.email);
            const isOwner = !!user?.email && circle.owner_id === user.email;

            return (
              <div key={circle.id} className="bg-white dark:bg-slate-900/90 dark:border-slate-700 [data-theme='hacker']_&:bg-[#0a0a0a] [data-theme='hacker']_&:border-[#00ff00] [data-theme='hacker']_&:hover:shadow-[0_0_12px_#00ff00] rounded-xl border overflow-hidden hover:shadow-lg dark:hover:shadow-violet-500/20 transition-all">
                {/* Header gradient */}
                <div className="h-24 relative bg-gradient-to-r from-blue-500 to-indigo-600">
                  <CircleCover circle={circle} user={user} />
                  {circle.is_featured &&
                  <Badge className="absolute top-2 left-2 bg-amber-500 text-white gap-1">
                      <Sparkles className="w-3 h-3" /> Featured
                    </Badge>
                  }
                </div>
                
                <div className="p-4">
                  {/* Category & Visibility */}
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {circle.category &&
                    <Badge className={cn("text-xs", categoryColors[circle.category] || categoryColors.other)}>
                        {circle.category}
                      </Badge>
                    }
                    <Badge variant="outline" className="bg-purple-200 text-foreground px-2.5 py-0.5 text-xs font-semibold rounded-md inline-flex items-center border transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                      {circle.visibility}
                    </Badge>
                  </div>

                  <h3 className="font-semibold text-slate-900 dark:text-white [data-theme='hacker']_&:text-[#00ff00] mb-1">{circle.name}</h3>
                  {circle.purpose &&
                  <p className="text-xs text-violet-600 mb-2">{circle.purpose}</p>
                  }
                  <p className="text-sm text-slate-500 dark:text-slate-400 [data-theme='hacker']_&:text-[#00cc00] mb-3 line-clamp-2">{circle.description}</p>
                  
                  {/* Values */}
                  {circle.values?.length > 0 &&
                  <div className="flex flex-wrap gap-1 mb-2">
                      {circle.values.slice(0, 3).map((val, i) =>
                    <Badge key={i} variant="outline" className="text-xs bg-violet-50">
                          <Heart className="w-2.5 h-2.5 mr-1" />{val}
                        </Badge>
                    )}
                    </div>
                  }

                  {/* Interests */}
                  {circle.interests?.length > 0 &&
                  <div className="flex flex-wrap gap-1 mb-3">
                      {circle.interests.slice(0, 3).map((int, i) =>
                    <Badge key={i} variant="outline" className="bg-fuchsia-300 text-foreground px-2.5 py-0.5 text-xs font-semibold rounded-md inline-flex items-center border transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
                          {int}
                        </Badge>
                    )}
                    </div>
                  }

                  {/* Member count */}
                  <div className="flex items-center gap-4 text-sm text-slate-500 dark:text-slate-400 [data-theme='hacker']_&:text-[#00ff00] mb-4">
                    <span className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      {circle.member_count || 0} members
                    </span>
                    {circle.meeting_frequency && circle.meeting_frequency !== 'as_needed' &&
                    <span className="text-xs capitalize">{circle.meeting_frequency}</span>
                    }
                  </div>

                  <DemoGroupNotice circle={circle} user={user} />
                  {joinMutation.isError && joinMutation.variables?.id === circle.id && <p role="alert" className="mb-2 text-xs text-destructive">{joinMutation.error.response?.data?.error || 'Could not join this group. Please try again.'}</p>}
                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    {isOwner && <Button variant="outline" onClick={() => setManageCircle(circle.id)} className="flex-1 rounded-xl">Manage</Button>}
                    {isMember || isOwner ?
                    <>
                        <Button asChild variant="outline" className="flex-1 rounded-xl gap-1">
                          <Link to={{ search: `?${new URLSearchParams([...searchParams, ['group', circle.id]])}` }}>
                            <ArrowRight className="w-4 h-4" />
                            Enter
                          </Link>
                        </Button>
                        {circle.chat_enabled &&
                      <Button
                        onClick={() => setActiveChat(circle)}
                        className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 gap-1">

                            <MessageCircle className="w-4 h-4" />
                            Chat
                          </Button>
                      }
                      </> :

                    circle.visibility !== 'public' ? <p className="text-xs text-muted-foreground">Ask the group owner for an invitation.</p> : <Button
                      onClick={() => joinMutation.mutate(circle)}
                      disabled={!user?.email || joinMutation.isPending}
                      className="w-full rounded-xl bg-violet-600 hover:bg-violet-700">

                        Join Group
                      </Button>
                    }
                  </div>
                  {(isMember || isOwner || circle.visibility === 'public') && <RecordKeepActions type="circle" id={circle.id} title={circle.name} watchAndPinOnly />}
                </div>
              </div>);

          })}
        </div>
        )}

        {viewMode === 'grid' && filteredCircles.length === 0 &&
        <div className="text-center py-16">
            <CircleDot className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No groups found</h3>
            <p className="text-slate-500 mb-6">Create your own group to gather like-minded people</p>
            <Button onClick={() => setCreateOpen(true)} className="bg-violet-600 hover:bg-violet-700 rounded-xl gap-2">
              <Plus className="w-4 h-4" />
              Create Group
            </Button>
          </div>
        }
      </div>

      {/* Modals */}
      <CreateCircleModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        user={user} />


      <CircleManageModal
        open={!!managedCircle}
        onOpenChange={(o) => !o && setManageCircle(null)}
        circle={managedCircle}
        currentUser={user} />


      {/* Circle Chat Panel */}
      {activeChat &&
      <div className={cn(
        "fixed z-50",
        chatExpanded ? "inset-4" : "bottom-4 right-4 w-96"
      )}>
          <CircleChatPanel
          circle={activeChat}
          user={user}
          onClose={() => setActiveChat(null)}
          expanded={chatExpanded}
          onToggleExpand={() => setChatExpanded(!chatExpanded)} />

        </div>
      }

    </div>
  );

}