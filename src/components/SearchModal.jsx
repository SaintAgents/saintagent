import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Search,
  Users,
  ShoppingBag,
  Target,
  Calendar,
  CircleDot,
  FileText,
  Folder,
  X,
  StickyNote,
  CalendarDays,
  Clock,
  LayoutGrid,
  Hash,
  ChevronRight
} from "lucide-react";
import { createPageUrl } from "@/utils";
import { useNavigate } from "react-router-dom";
import UserDrilldown from "@/components/search/UserDrilldown";
import { searchAppPages } from '@/components/hud/sidebarSettingsSearch';
import RecentPageSearches from '@/components/search/RecentPageSearches';
import useRecentPageSearches from '@/components/search/useRecentPageSearches';

// Available pages for search
const APP_PAGES = [
  { name: 'CommandDeck', label: 'Command Deck', description: 'Main dashboard' },
  { name: 'Profile', label: 'Profile', description: 'Your profile' },
  { name: 'Messages', label: 'Messages', description: 'Direct messages' },
  { name: 'Missions', label: 'Missions', description: 'Browse missions' },
  { name: 'Marketplace', label: 'Marketplace', description: 'Offers & services' },
  { name: 'Circles', label: 'Circles', description: 'Community circles' },
  { name: 'Projects', label: 'Projects', description: 'Project management' },
  { name: 'Deals', label: 'Deals', description: 'Deal pipeline' },
  { name: 'CommunityFeed', label: 'Community Feed', description: 'Posts & updates' },
  { name: 'ActivityFeed', label: 'Activity Feed', description: 'Recent activity' },
  { name: 'Events', label: 'Events', description: 'Upcoming events' },
  { name: 'Meetings', label: 'Meetings', description: 'Scheduled meetings' },
  { name: 'Schedule', label: 'Schedule', description: 'Calendar view' },
  { name: 'Broadcast', label: 'Broadcast', description: 'Live broadcasts' },
  { name: 'News', label: 'News', description: 'Platform news' },
  { name: 'Quests', label: 'Quests', description: 'Available quests' },
  { name: 'Leaderboards', label: 'Leaderboards', description: 'Rankings' },
  { name: 'Settings', label: 'Settings', description: 'App settings' },
  { name: 'Admin', label: 'Admin', description: 'Admin panel' },
  { name: 'Notes', label: 'Notes', description: 'Your notes' },
  { name: 'DailyOps', label: 'Daily Ops', description: 'Daily operations' },
  { name: 'Forum', label: 'Forum', description: 'Discussion forum' },
  { name: 'SpiritTube', label: 'Spirit Tube', description: 'Video content' },
  { name: 'LearningHub', label: 'Learning Hub', description: 'Courses & learning' },
  { name: 'CRM', label: 'CRM', description: 'Contact management' },
  { name: 'Profiles', label: 'Profiles', description: 'Browse profiles' },
  { name: 'Matches', label: 'Matches', description: 'Your matches' },
  { name: 'AffiliateCenter', label: 'Affiliate Center', description: 'Referral program' },
];

export default function SearchModal({ open, onClose, onSelect, initialQuery }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('all');
  const [showAll, setShowAll] = useState(true); // Default to showing all results on arrival
  const [drilldownProfile, setDrilldownProfile] = useState(null);
  useEffect(() => {
    if (open && initialQuery) {
      setQuery(initialQuery);
      setTab('all');
      setDrilldownProfile(null);
    }
  }, [open, initialQuery]);

  const { data: profiles = [], isLoading: profilesLoading } = useQuery({
    queryKey: ['searchProfiles'],
    queryFn: () => base44.entities.UserProfile.list('-created_date', 500),
    enabled: open,
    staleTime: 300000,
  });

  const { data: listings = [], isLoading: listingsLoading } = useQuery({
    queryKey: ['searchListings'],
    queryFn: () => base44.entities.Listing.list('-created_date', 50),
    enabled: open,
    staleTime: 300000,
  });

  const { data: missions = [] } = useQuery({
    queryKey: ['searchMissions'],
    queryFn: () => base44.entities.Mission.list('-created_date', 50),
    enabled: open,
    staleTime: 300000,
  });

  const { data: circles = [] } = useQuery({
    queryKey: ['searchCircles'],
    queryFn: () => base44.entities.Circle.list('-created_date', 50),
    enabled: open,
    staleTime: 300000,
  });

  const { data: posts = [] } = useQuery({
    queryKey: ['searchPosts'],
    queryFn: () => base44.entities.Post.list('-created_date', 50),
    enabled: open,
    staleTime: 300000,
  });

  const { data: projects = [] } = useQuery({
    queryKey: ['searchProjects'],
    queryFn: () => base44.entities.Project.list('-created_date', 50),
    enabled: open,
    staleTime: 300000,
  });

  // Daily Logs
  const { data: dailyLogs = [] } = useQuery({
    queryKey: ['searchDailyLogs'],
    queryFn: () => base44.entities.DailyLog.list('-date', 100),
    enabled: open,
    staleTime: 300000,
  });

  // Notes
  const { data: notes = [] } = useQuery({
    queryKey: ['searchNotes'],
    queryFn: () => base44.entities.Note.list('-updated_date', 100),
    enabled: open,
    staleTime: 300000,
  });

  // Meetings
  const { data: meetings = [] } = useQuery({
    queryKey: ['searchMeetings'],
    queryFn: () => base44.entities.Meeting.list('-scheduled_time', 100),
    enabled: open,
    staleTime: 300000,
  });

  // Events
  const { data: events = [] } = useQuery({
    queryKey: ['searchEvents'],
    queryFn: () => base44.entities.Event.list('-start_time', 100),
    enabled: open,
    staleTime: 300000,
  });

  const searchHistory = useRecentPageSearches(query);
  const handleSearch = (e) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) searchHistory.remember(query);
    if (e.key === 'Enter' && !query.trim()) {
      setShowAll(true);
    }
  };

  const filterResults = (items, fields = null) => {
    const searchTerm = (query || '').toLowerCase().trim();
    
    // No query: show all if showAll flag is set, otherwise empty
    if (!searchTerm) return showAll ? items : [];
    
    // Remove @ prefix for handle searches
    const cleanedTerm = searchTerm.replace(/^@/, '');
    
    return items.filter(item => {
      if (fields) {
        return fields.some(field => {
          const value = item[field];
          if (!value) return false;
          return String(value).toLowerCase().includes(cleanedTerm);
        });
      }
      return JSON.stringify(item).toLowerCase().includes(cleanedTerm);
    });
  };

  // Search profiles by handle, display_name, bio, email, sa_number, alias
  const filteredProfiles = filterResults(profiles, ['handle', 'display_name', 'bio', 'user_id', 'sa_number', 'alias']);
  const filteredListings = filterResults(listings, ['title', 'description', 'owner_name']);
  const filteredMissions = filterResults(missions, ['title', 'description', 'objective']);
  const filteredCircles = filterResults(circles, ['name', 'description', 'purpose']);
  const filteredPosts = filterResults(posts, ['content', 'title']);
  
  // Extract hashtags from posts and filter by search query
  const extractHashtags = (postsArray) => {
    const tagMap = new Map();
    postsArray.forEach(post => {
      const content = post.content || '';
      const matches = content.match(/#[\w]+/g) || [];
      matches.forEach(tag => {
        const normalizedTag = tag.toLowerCase();
        if (!tagMap.has(normalizedTag)) {
          tagMap.set(normalizedTag, { tag: normalizedTag, count: 0, posts: [] });
        }
        const entry = tagMap.get(normalizedTag);
        entry.count++;
        if (!entry.posts.includes(post.id)) {
          entry.posts.push(post.id);
        }
      });
    });
    return Array.from(tagMap.values()).sort((a, b) => b.count - a.count);
  };
  
  const allHashtags = extractHashtags(posts);
  const filteredHashtags = query.trim() 
    ? allHashtags.filter(h => h.tag.includes(query.toLowerCase().replace(/^#/, '')))
    : (showAll ? allHashtags.slice(0, 10) : []);
  const filteredProjects = filterResults(projects, ['title', 'description']);
  
  // New: Daily Logs, Notes, Meetings, Events
  const filteredDailyLogs = filterResults(dailyLogs, ['overview', 'date']);
  const filteredNotes = filterResults(notes, ['title', 'content']);
  const filteredMeetings = filterResults(meetings, ['title', 'host_name', 'guest_name']);
  const filteredEvents = filterResults(events, ['title', 'description', 'location']);

  // Filter pages - always search when query exists
  const filteredPages = query.trim()
    ? searchAppPages(APP_PAGES, query)
    : (showAll ? APP_PAGES.slice(0, 8) : []);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl p-0 top-[120px] translate-y-0" style={{ top: '120px', transform: 'translateX(-50%)' }}>
        <div className="p-4 border-b" {...searchHistory.focusProps}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search people, offers, missions, circles... (press Enter to browse all)"
              value={query}
              onChange={(e) => { setQuery(e.target.value); if (!e.target.value) setShowAll(true); setDrilldownProfile(null); }}
              onKeyDown={handleSearch}
              className="pl-10 pr-10 h-12 rounded-xl"
              autoFocus
            />
            {query && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2"
                onClick={() => setQuery('')}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
            <RecentPageSearches suggestions={searchHistory.suggestions} onSelect={term => { setQuery(term); setDrilldownProfile(null); }} />
          </div>
        </div>

        {drilldownProfile ? (
          <UserDrilldown
            profile={drilldownProfile}
            onBack={() => setDrilldownProfile(null)}
            onSelect={onSelect}
            onClose={onClose}
          />
        ) : (<>
        <Tabs value={tab} onValueChange={setTab} className="px-4">
          <TabsList className="w-full grid grid-cols-13 gap-0.5">
            <TabsTrigger value="all" title="All Results" className="text-xs px-1">All</TabsTrigger>
            <TabsTrigger value="pages" title="Pages">
              <LayoutGrid className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="people" title="People">
              <Users className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="hashtags" title="Hashtags">
              <Hash className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="dailylogs" title="Daily Logs">
              <CalendarDays className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="notes" title="Notes">
              <StickyNote className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="meetings" title="Meetings">
              <Clock className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="events" title="Events">
              <Calendar className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="offers" title="Offers">
              <ShoppingBag className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="missions" title="Missions">
              <Target className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="circles" title="Circles">
              <CircleDot className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="projects" title="Projects">
              <Folder className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="posts" title="Posts">
              <FileText className="w-4 h-4" />
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <ScrollArea className="h-96 px-4 pb-4">
          {(
            <div className="space-y-2">
              {/* Pages */}
              {(tab === 'all' || tab === 'pages') && filteredPages.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Pages</h3>}
                  {filteredPages.map(page => (
                    <button
                      key={page.name}
                      onClick={() => { searchHistory.remember(query); navigate(createPageUrl(page.name)); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <LayoutGrid className="w-10 h-10 p-2 rounded-lg bg-slate-100 text-slate-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{page.label}</p>
                        <p className="text-sm text-slate-500">{page.description}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Hashtags */}
              {(tab === 'all' || tab === 'hashtags') && filteredHashtags.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Hashtags</h3>}
                  {filteredHashtags.map(hashtag => (
                    <button
                      key={hashtag.tag}
                      onClick={() => { 
                        setQuery(hashtag.tag);
                        setTab('posts');
                      }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <Hash className="w-10 h-10 p-2 rounded-lg bg-violet-100 text-violet-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{hashtag.tag}</p>
                        <p className="text-sm text-slate-500">{hashtag.count} posts</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {(tab === 'all' || tab === 'people') && filteredProfiles.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">People</h3>}
                  {filteredProfiles.map(profile => (
                    <div key={profile.id} className="flex items-center gap-0 rounded-xl hover:bg-slate-50 group">
                      <button
                        onClick={() => {
                          onSelect?.('profile', profile);
                        }}
                        className="flex items-center gap-3 p-3 flex-1 min-w-0 text-left"
                      >
                        <Avatar className="w-10 h-10 cursor-pointer" data-user-id={profile.user_id}>
                          <AvatarImage src={profile.avatar_url} />
                          <AvatarFallback>{profile.display_name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900">{profile.display_name}</p>
                          <p className="text-sm text-slate-500 truncate">@{profile.handle} {profile.sa_number && `• SA#${profile.sa_number}`} {profile.user_id && `• ${profile.user_id}`}</p>
                        </div>
                      </button>
                      <button
                        onClick={() => setDrilldownProfile(profile)}
                        className="p-2 mr-2 rounded-lg bg-violet-50 hover:bg-violet-100 transition-colors shrink-0 border border-violet-200"
                        title={`Drilldown: see all items for ${profile.display_name}`}
                      >
                        <ChevronRight className="w-5 h-5 text-violet-600" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {(tab === 'all' || tab === 'offers') && filteredListings.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Offers</h3>}
                  {filteredListings.map(listing => (
                    <button
                      key={listing.id}
                      onClick={() => { onSelect?.('listing', listing); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <ShoppingBag className="w-10 h-10 p-2 rounded-lg bg-emerald-100 text-emerald-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{listing.title}</p>
                        <p className="text-sm text-slate-500">{listing.is_free ? 'Free' : `$${listing.price_amount}`}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {(tab === 'all' || tab === 'missions') && filteredMissions.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Missions</h3>}
                  {filteredMissions.map(mission => (
                    <button
                      key={mission.id}
                      onClick={() => { onSelect?.('mission', mission); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <Target className="w-10 h-10 p-2 rounded-lg bg-amber-100 text-amber-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{mission.title}</p>
                        <p className="text-sm text-slate-500">{mission.participant_count} joined</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {(tab === 'all' || tab === 'circles') && filteredCircles.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Circles</h3>}
                  {filteredCircles.map(circle => (
                    <button
                      key={circle.id}
                      onClick={() => { onSelect?.('circle', circle); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <CircleDot className="w-10 h-10 p-2 rounded-lg bg-blue-100 text-blue-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{circle.name}</p>
                        <p className="text-sm text-slate-500">{circle.member_count} members</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Daily Logs */}
              {(tab === 'all' || tab === 'dailylogs') && filteredDailyLogs.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Daily Logs</h3>}
                  {filteredDailyLogs.map(log => (
                    <button
                      key={log.id}
                      onClick={() => { onSelect?.('dailylog', log); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <CalendarDays className="w-10 h-10 p-2 rounded-lg bg-violet-100 text-violet-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{log.date}</p>
                        <p className="text-sm text-slate-500 truncate">{log.overview || 'No overview'}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Notes */}
              {(tab === 'all' || tab === 'notes') && filteredNotes.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Notes</h3>}
                  {filteredNotes.map(note => (
                    <button
                      key={note.id}
                      onClick={() => { onSelect?.('note', note); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <StickyNote className="w-10 h-10 p-2 rounded-lg bg-amber-100 text-amber-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{note.title || 'Untitled Note'}</p>
                        <p className="text-sm text-slate-500 truncate">{note.content?.substring(0, 60) || ''}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Meetings */}
              {(tab === 'all' || tab === 'meetings') && filteredMeetings.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Meetings</h3>}
                  {filteredMeetings.map(meeting => (
                    <button
                      key={meeting.id}
                      onClick={() => { onSelect?.('meeting', meeting); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <Clock className="w-10 h-10 p-2 rounded-lg bg-indigo-100 text-indigo-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{meeting.title}</p>
                        <p className="text-sm text-slate-500">
                          {meeting.scheduled_time ? new Date(meeting.scheduled_time).toLocaleDateString() : 'No date'} • {meeting.host_name || 'Unknown host'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Events */}
              {(tab === 'all' || tab === 'events') && filteredEvents.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Events</h3>}
                  {filteredEvents.map(event => (
                    <button
                      key={event.id}
                      onClick={() => { onSelect?.('event', event); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <Calendar className="w-10 h-10 p-2 rounded-lg bg-rose-100 text-rose-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{event.title}</p>
                        <p className="text-sm text-slate-500">
                          {event.start_time ? new Date(event.start_time).toLocaleDateString() : 'No date'} {event.location && `• ${event.location}`}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Projects */}
              {(tab === 'all' || tab === 'projects') && filteredProjects.length > 0 && (
                <div>
                  {tab === 'all' && <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Projects</h3>}
                  {filteredProjects.map(project => (
                    <button
                      key={project.id}
                      onClick={() => { onSelect?.('project', project); onClose(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50"
                    >
                      <Folder className="w-10 h-10 p-2 rounded-lg bg-cyan-100 text-cyan-600" />
                      <div className="text-left flex-1">
                        <p className="font-medium text-slate-900">{project.title}</p>
                        <p className="text-sm text-slate-500 truncate">{project.description || 'No description'}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {filteredPages.length === 0 && filteredProfiles.length === 0 && filteredListings.length === 0 && 
               filteredMissions.length === 0 && filteredCircles.length === 0 && 
               filteredPosts.length === 0 && filteredProjects.length === 0 &&
               filteredDailyLogs.length === 0 && filteredNotes.length === 0 &&
               filteredMeetings.length === 0 && filteredEvents.length === 0 &&
               filteredHashtags.length === 0 && (
                <div className="text-center py-12 text-slate-400">
                  {(profilesLoading || listingsLoading) ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-violet-500" />
                      <p>Searching...</p>
                    </div>
                  ) : (
                    <>
                      <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p>No results found{query ? ` for "${query}"` : ''}</p>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </ScrollArea>
        </>)}
      </DialogContent>
    </Dialog>
  );
}