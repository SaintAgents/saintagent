import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Search, X, Filter, Users, ShoppingBag, Target, Calendar, 
  CircleDot, FileText, Folder, LayoutGrid, SlidersHorizontal,
  Loader2, StickyNote, Clock, LayoutDashboard, Sparkles, ChevronDown,
  GripVertical
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import AdvancedSearchFilters from "./AdvancedSearchFilters";
import SearchResultCard from "./SearchResultCard";
import SavedFiltersPanel from "./SavedFiltersPanel";
import SortOptionsPanel from "./SortOptionsPanel";
import AISuggestedFilters from "./AISuggestedFilters";
import { searchAppPages } from '@/components/hud/sidebarSettingsSearch';
import RecentPageSearches from '@/components/search/RecentPageSearches';
import useRecentPageSearches from '@/components/search/useRecentPageSearches';
import useMemberSearch, { isMemberDirectoryQuery, memberSearchPath } from '@/components/search/useMemberSearch';

const TAB_CONFIG = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'pages', label: 'Pages', icon: LayoutDashboard },
  { id: 'people', label: 'People', icon: Users },
  { id: 'missions', label: 'Missions', icon: Target },
  { id: 'circles', label: 'Circles', icon: CircleDot },
  { id: 'offers', label: 'Offers', icon: ShoppingBag },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'posts', label: 'Posts', icon: FileText },
  { id: 'projects', label: 'Projects', icon: Folder },
];

// All application pages for search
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

// Quick action pages
const QUICK_PAGES = APP_PAGES.slice(0, 7);

export default function AdvancedSearchModal({ open, onClose, onSelect, initialQuery = '', continuedTab }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);
  const [tab, setTab] = useState('all');
  const [showFilters, setShowFilters] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const [filters, setFilters] = useState({});
  const [expandedSections, setExpandedSections] = useState(['location']);
  const [sortBy, setSortBy] = useState('relevance');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showAISuggestions, setShowAISuggestions] = useState(true);
  const { recent: recentSearches, remember: saveRecentSearch, suggestions, focusProps } = useRecentPageSearches(query);
  const [filterPanelWidth, setFilterPanelWidth] = useState(320);
  const [isResizing, setIsResizing] = useState(false);


  
  const browsingMembers = isMemberDirectoryQuery(query);
  useEffect(() => {
    if (!open) return;
    const directory = isMemberDirectoryQuery(initialQuery);
    setQuery(directory ? '' : initialQuery);
    if (!directory && !continuedTab) return;
    setTab(directory ? 'people' : continuedTab);
    setFilters({});
    setSortBy('relevance');
    setSortOrder('desc');
    if (directory) setShowFilters(true);
  }, [open, initialQuery, continuedTab]);

  useEffect(() => {
    if (open && browsingMembers) { setTab('people'); setShowFilters(true); }
  }, [open, browsingMembers]);

  // Fetch current user
  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    staleTime: 300000
  });

  const memberSearch = useMemberSearch({ search: query, filters, sortBy, sortOrder, enabled: open && ['all', 'people'].includes(tab) });
  const profiles = memberSearch.rows;

  const { data: listings = [], isLoading: loadingListings } = useQuery({
    queryKey: ['searchListings'],
    queryFn: () => base44.entities.Listing.list('-created_date', 100),
    enabled: open,
    staleTime: 30000
  });

  const { data: missions = [], isLoading: loadingMissions } = useQuery({
    queryKey: ['searchMissions'],
    queryFn: () => base44.entities.Mission.list('-created_date', 100),
    enabled: open,
    staleTime: 30000
  });

  const { data: circles = [], isLoading: loadingCircles } = useQuery({
    queryKey: ['searchCircles'],
    queryFn: () => base44.entities.Circle.list('-created_date', 100),
    enabled: open,
    staleTime: 30000
  });

  const { data: events = [], isLoading: loadingEvents } = useQuery({
    queryKey: ['searchEvents'],
    queryFn: () => base44.entities.Event.list('-start_time', 100),
    enabled: open,
    staleTime: 30000
  });

  const { data: posts = [], isLoading: loadingPosts } = useQuery({
    queryKey: ['searchPosts'],
    queryFn: () => base44.entities.Post.list('-created_date', 100),
    enabled: open,
    staleTime: 30000
  });

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
    queryKey: ['searchProjects'],
    queryFn: () => base44.entities.Project.list('-created_date', 100),
    enabled: open,
    staleTime: 30000
  });

  const isLoading = tab === 'people' ? memberSearch.isLoading : tab === 'all'
    ? memberSearch.isLoading || loadingListings || loadingMissions || loadingCircles || loadingEvents || loadingPosts || loadingProjects
    : ({ offers: loadingListings, missions: loadingMissions, circles: loadingCircles, events: loadingEvents, posts: loadingPosts, projects: loadingProjects })[tab];

  // Filter and search logic
  const applyFilters = useCallback((items, type) => {
    let result = [...items];

    // Text search
    if (query) {
      const searchTerm = query.toLowerCase().trim().replace(/^@/, '');
      result = result.filter(item => {
        const searchableText = JSON.stringify(item).toLowerCase();
        return searchableText.includes(searchTerm);
      });
    }

    // Location filter
    if (filters.location) {
      const loc = filters.location.toLowerCase();
      result = result.filter(item => {
        const itemLoc = (item.location || item.region || '').toLowerCase();
        return itemLoc.includes(loc);
      });
    }

    // Region filter
    if (filters.region) {
      result = result.filter(item => {
        return item.region === filters.region || item.location?.includes(filters.region);
      });
    }

    // Date range filter
    if (filters.dateFrom || filters.dateTo) {
      result = result.filter(item => {
        const itemDate = new Date(item.created_date || item.start_time || item.scheduled_time);
        if (filters.dateFrom && itemDate < new Date(filters.dateFrom)) return false;
        if (filters.dateTo && itemDate > new Date(filters.dateTo)) return false;
        return true;
      });
    }

    // Status filter
    if (filters.status && filters.status !== 'any') {
      result = result.filter(item => item.status === filters.status);
    }

    // Type-specific filters
    if (type === 'mission') {
      // Mission type filter
      if (filters.missionTypes?.length > 0) {
        result = result.filter(item => 
          filters.missionTypes.includes(item.mission_type)
        );
      }
    }

    if (type === 'circle') {
      // Member count filter
      if (filters.minMembers) {
        result = result.filter(item => (item.member_count || 0) >= filters.minMembers);
      }
      if (filters.maxMembers && filters.maxMembers < 1000) {
        result = result.filter(item => (item.member_count || 0) <= filters.maxMembers);
      }
      // Category filter
      if (filters.circleCategory) {
        result = result.filter(item => item.category === filters.circleCategory);
      }
      // Visibility filter
      if (filters.visibility && filters.visibility !== 'any') {
        result = result.filter(item => item.visibility === filters.visibility);
      }
    }

    if (type === 'listing') {
      // Price filter
      if (filters.isFree) {
        result = result.filter(item => item.is_free === true);
      } else {
        if (filters.priceMin !== undefined) {
          result = result.filter(item => (item.price_amount || 0) >= filters.priceMin);
        }
        if (filters.priceMax !== undefined) {
          result = result.filter(item => (item.price_amount || 0) <= filters.priceMax);
        }
      }
      // Category filter
      if (filters.listingCategory) {
        result = result.filter(item => item.category === filters.listingCategory);
      }
    }

    return result;
  }, [query, filters]);

  // Filter pages based on query - ALWAYS show all pages when Pages tab is selected
  const filteredPages = useMemo(() => {
    // If on pages tab with no query, show ALL pages
    if (tab === 'pages' && !query.trim()) {
      return APP_PAGES;
    }
    // Otherwise filter by query
    if (!query.trim()) return [];
    return searchAppPages(APP_PAGES, query);
  }, [query, tab]);

  // Sort function
  const sortResults = useCallback((items, type) => {
    if (sortBy === 'relevance' || !sortBy) return items;
    
    return [...items].sort((a, b) => {
      let aVal = a[sortBy];
      let bVal = b[sortBy];
      
      // Handle dates
      if (sortBy.includes('date') || sortBy.includes('time')) {
        aVal = new Date(aVal || 0).getTime();
        bVal = new Date(bVal || 0).getTime();
      }
      
      // Handle numbers
      if (typeof aVal === 'number' || typeof bVal === 'number') {
        aVal = aVal || 0;
        bVal = bVal || 0;
      }
      
      // Handle strings
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return sortOrder === 'asc' 
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      
      return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    });
  }, [sortBy, sortOrder]);

  // Filtered and sorted results
  const filteredResults = useMemo(() => ({
    pages: filteredPages,
    profiles,
    listings: sortResults(applyFilters(listings, 'listing'), 'listing'),
    missions: sortResults(applyFilters(missions, 'mission'), 'mission'),
    circles: sortResults(applyFilters(circles, 'circle'), 'circle'),
    events: sortResults(applyFilters(events, 'event'), 'event'),
    posts: sortResults(applyFilters(posts, 'post'), 'post'),
    projects: sortResults(applyFilters(projects, 'project'), 'project'),
  }), [filteredPages, profiles, listings, missions, circles, events, posts, projects, applyFilters, sortResults]);

  const totalResults = Object.values(filteredResults).reduce((sum, arr) => sum + arr.length, 0) - profiles.length + memberSearch.total;
  const resultCount = key => key === 'all' ? totalResults : key === 'people' ? memberSearch.total
    : filteredResults[key === 'offers' ? 'listings' : key]?.length ?? 0;
  const activeCount = resultCount(tab);

  const handleSelect = (type, item) => {
    if (query) saveRecentSearch(query);
    if (type === 'profile') navigate(memberSearchPath(item));
    else onSelect?.(type, item);
    onClose();
  };

  const handlePageNav = (pageName) => {
    if (query) saveRecentSearch(query);
    navigate(createPageUrl(pageName));
    onClose();
  };

  const resetFilters = () => {
    setFilters({});
    setSortBy('relevance');
    setSortOrder('desc');
  };

  const handleSortChange = (newSortBy, newSortOrder) => {
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
  };

  const handleAISuggestion = (suggestedFilters, searchTerm) => {
    if (suggestedFilters && Object.keys(suggestedFilters).length > 0) {
      setFilters(prev => ({ ...prev, ...suggestedFilters }));
    }
    if (searchTerm) {
      setQuery(searchTerm);
    }
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section)
        : [...prev, section]
    );
  };

  const hasActiveFilters = Object.keys(filters).some(key => {
    const val = filters[key];
    if (Array.isArray(val)) return val.length > 0;
    if (typeof val === 'boolean') return val;
    if (val === 'any') return false;
    return !!val;
  });

  const [tabPage, setTabPage] = useState(0);
  const PAGE_SIZE = 10;

  // Reset pagination when tab or query changes
  useEffect(() => {
    setTabPage(0);
  }, [tab, query]);

  const renderResults = (type, items, limit = 5) => {
    if (items.length === 0) return null;
    if (tab === 'people') return <div className="space-y-1">
      {items.map(item => <SearchResultCard key={item.id} type={type} item={item} onClick={handleSelect} />)}
      {memberSearch.hasNextPage && <Button variant="outline" disabled={memberSearch.isFetchingNextPage} onClick={() => memberSearch.fetchNextPage()}>
        {memberSearch.isFetchingNextPage ? 'Loading…' : `Load more people (${items.length} of ${memberSearch.total})`}
      </Button>}
    </div>;

    // "All" tab: show limited items with "show all" link
    if (tab === 'all') {
      const displayItems = items.slice(0, limit);
      return (
        <div className="space-y-1">
          {displayItems.map(item => (
            <SearchResultCard
              key={item.id}
              type={type}
              item={item}
              onClick={handleSelect}
            />
          ))}
          {items.length > limit && (
            <div className="flex justify-center mt-2 px-2">
              <button 
                className="w-1/2 max-w-[200px] py-1.5 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-md"
                style={{ border: '2px solid #8b5cf6' }}
                onClick={() => setTab(type === 'profile' ? 'people' : type + 's')}
              >
                Show all {items.length} →
              </button>
            </div>
          )}
        </div>
      );
    }

    // Individual tabs: paginated
    const totalPages = Math.ceil(items.length / PAGE_SIZE);
    const start = tabPage * PAGE_SIZE;
    const displayItems = items.slice(start, start + PAGE_SIZE);

    return (
      <div className="space-y-1">
        {displayItems.map(item => (
          <SearchResultCard
            key={item.id}
            type={type}
            item={item}
            onClick={handleSelect}
          />
        ))}
        {(totalPages > 1 || tabPage > 0) && (
          <div className="pt-2 mt-2 border-t border-slate-200">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] text-slate-600 shrink-0">
                {start + 1}–{Math.min(start + PAGE_SIZE, items.length)} of {items.length}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  className="h-6 px-2 text-[11px] font-medium rounded bg-white disabled:opacity-40"
                  style={{ border: '2px solid #cbd5e1' }}
                  disabled={tabPage === 0}
                  onClick={() => setTabPage(p => p - 1)}
                >
                  ← Prev
                </button>
                <span className="text-[11px] text-slate-600 px-1">
                  {tabPage + 1}/{totalPages}
                </span>
                <button
                  className="h-6 px-2 text-[11px] font-medium rounded bg-white disabled:opacity-40"
                  style={{ border: '2px solid #cbd5e1' }}
                  disabled={tabPage >= totalPages - 1}
                  onClick={() => setTabPage(p => p + 1)}
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-6xl p-0 h-[90dvh] max-h-[90dvh] overflow-hidden flex flex-col" aria-describedby={undefined}
        onInteractOutside={event => {
          if (event.target instanceof Element && event.target.closest('[data-topbar-collapse]')) event.preventDefault();
        }}>
        <div className="sr-only">
          <h2 data-assistant-popup-title>Advanced Search</h2>
        </div>
        {/* Search Header */}
        <div className="p-4 border-b bg-white z-10 shrink-0">
          <div className="flex items-center gap-2">
            <div className="relative flex-1" {...focusProps}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder={tab === 'people' ? 'Filter members by name, handle, or SA number…' : 'Search site features, people, missions, and more…'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) saveRecentSearch(query); }}
                className="pl-10 pr-10 h-12 rounded-xl text-base"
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
              <RecentPageSearches suggestions={suggestions} onSelect={setQuery} />
            </div>
            <Button
              variant={showFilters ? "default" : "outline"}
              size="icon"
              className="h-12 w-12"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="w-5 h-5" />
            </Button>
          </div>

          {/* Quick Pages */}
          {tab !== 'people' && !query && !hasActiveFilters && (
            <div className="flex items-center gap-2 mt-3 overflow-x-auto pb-1">
              <span className="text-xs text-slate-500 shrink-0">Quick:</span>
              {QUICK_PAGES.map(page => (
                <Badge
                  key={page.name}
                  variant="secondary"
                  className="cursor-pointer shrink-0"
                  onClick={() => handlePageNav(page.name)}
                >
                  {page.label}
                </Badge>
              ))}
            </div>
          )}

          {/* Active filters indicator */}
          {hasActiveFilters && (
            <div className="flex items-center gap-2 mt-2">
              <Filter className="w-4 h-4 text-violet-500" />
              <span className="text-sm text-violet-600">Filters active</span>
              <Button variant="ghost" size="sm" className="text-xs h-6" onClick={resetFilters}>
                Clear all
              </Button>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="px-4 pt-2 border-b shrink-0">
          <Tabs value={tab} onValueChange={setTab} className="overflow-x-auto">
            <TabsList className="min-w-full w-max justify-start bg-transparent gap-1 h-auto p-0 pb-2">
              {TAB_CONFIG.map(t => {
                const Icon = t.icon;
                const count = resultCount(t.id);
                return (
                  <TabsTrigger 
                    key={t.id} 
                    value={t.id}
                    className="data-[state=active]:bg-violet-100 data-[state=active]:text-violet-700 gap-1.5 px-3"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{t.label}</span>
                    {count > 0 && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 h-4">
                        {count}
                      </Badge>
                    )}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        </div>

        {/* Content */}
        <div className="flex flex-1 min-h-0 flex-col overflow-hidden md:flex-row">
          {/* Filters Panel */}
          {showFilters && (
            <div 
              className="relative flex max-h-[35%] w-full shrink-0 flex-col overflow-hidden border-b md:max-h-none md:w-[var(--search-filter-width)] md:border-b-0 md:border-r"
              style={{ '--search-filter-width': `${filterPanelWidth}px` }}
            >
              <ScrollArea className="flex-1 h-full">
                <div className="p-4 space-y-4">
                  {/* AI Suggestions - collapsible */}
                  {showAISuggestions && (
                    <AISuggestedFilters
                      currentUser={currentUser}
                      activeTab={tab}
                      onApplySuggestion={handleAISuggestion}
                      recentSearches={recentSearches}
                    />
                  )}

                  <AdvancedSearchFilters
                    filters={filters}
                    onFilterChange={setFilters}
                    onReset={resetFilters}
                    activeTab={tab}
                    expandedSections={expandedSections}
                    onToggleSection={toggleSection}
                  />

                  {/* Saved Filters */}
                  <SavedFiltersPanel
                    currentFilters={filters}
                    onApplyFilter={setFilters}
                    entityType={tab}
                    currentUser={currentUser}
                  />
                </div>
              </ScrollArea>
              {/* Resize handle */}
              <div
                className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize hover:bg-violet-200 transition-colors hidden md:flex items-center justify-center group"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setIsResizing(true);
                  const startX = e.clientX;
                  const startWidth = filterPanelWidth;
                  
                  const onMouseMove = (e) => {
                    const newWidth = Math.min(500, Math.max(250, startWidth + (e.clientX - startX)));
                    setFilterPanelWidth(newWidth);
                  };
                  
                  const onMouseUp = () => {
                    setIsResizing(false);
                    document.removeEventListener('mousemove', onMouseMove);
                    document.removeEventListener('mouseup', onMouseUp);
                  };
                  
                  document.addEventListener('mousemove', onMouseMove);
                  document.addEventListener('mouseup', onMouseUp);
                }}
              >
                <GripVertical className="w-3 h-3 text-slate-300 group-hover:text-violet-500 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          )}

          {/* Results */}
          <ScrollArea className="min-h-0 min-w-0 flex-1 md:h-full">
            <div className="p-4">
              {/* Sort bar */}
              {(query || hasActiveFilters || tab === 'people') && tab !== 'pages' && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <span className="text-sm text-slate-500" aria-live="polite">{!isLoading && !(tab === 'people' && memberSearch.isError && !profiles.length) && `${activeCount} ${tab === 'people' ? 'members' : 'results'}`}</span>
                  <SortOptionsPanel
                    activeTab={tab}
                    sortBy={sortBy}
                    sortOrder={sortOrder}
                    onSortChange={handleSortChange}
                  />
                </div>
              )}

              {/* Recent searches when empty */}
              {tab !== 'people' && !query && !hasActiveFilters && recentSearches.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-slate-500 mb-2 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Recent searches
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {recentSearches.slice(0, 8).map((term, i) => (
                      <Badge
                        key={i}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => setQuery(term)}
                      >
                        {term}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
                </div>
              ) : (
                <div className="space-y-6">
                  {/* All tab - show grouped results */}
                  {tab === 'all' && (
                    <>
                      {/* Pages section */}
                      {filteredResults.pages.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <LayoutDashboard className="w-4 h-4" /> Pages ({filteredResults.pages.length})
                          </h3>
                          <div className="space-y-1">
                            {filteredResults.pages.slice(0, 5).map(page => (
                              <button
                                key={page.name}
                                onClick={() => handlePageNav(page.name)}
                                className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 rounded-lg text-left"
                              >
                                <LayoutDashboard className="w-8 h-8 p-1.5 rounded-lg bg-violet-100 text-violet-600" />
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-slate-900 truncate">{page.label}</p>
                                  <p className="text-xs text-slate-500 truncate">{page.description}</p>
                                </div>
                              </button>
                            ))}
                            {filteredResults.pages.length > 5 && (
                              <div className="flex justify-center mt-2 px-2">
                                <button 
                                  className="w-1/2 max-w-[200px] py-1.5 text-xs font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-md"
                                  style={{ border: '2px solid #8b5cf6' }}
                                  onClick={() => setTab('pages')}
                                >
                                  Show all {filteredResults.pages.length} pages →
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {filteredResults.profiles.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <Users className="w-4 h-4" /> People ({filteredResults.profiles.length})
                          </h3>
                          {renderResults('profile', filteredResults.profiles)}
                        </div>
                      )}

                      {filteredResults.missions.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <Target className="w-4 h-4" /> Missions ({filteredResults.missions.length})
                          </h3>
                          {renderResults('mission', filteredResults.missions)}
                        </div>
                      )}

                      {filteredResults.circles.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <CircleDot className="w-4 h-4" /> Circles ({filteredResults.circles.length})
                          </h3>
                          {renderResults('circle', filteredResults.circles)}
                        </div>
                      )}

                      {filteredResults.listings.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <ShoppingBag className="w-4 h-4" /> Offers ({filteredResults.listings.length})
                          </h3>
                          {renderResults('listing', filteredResults.listings)}
                        </div>
                      )}

                      {filteredResults.events.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <Calendar className="w-4 h-4" /> Events ({filteredResults.events.length})
                          </h3>
                          {renderResults('event', filteredResults.events)}
                        </div>
                      )}

                      {filteredResults.posts.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <FileText className="w-4 h-4" /> Posts ({filteredResults.posts.length})
                          </h3>
                          {renderResults('post', filteredResults.posts)}
                        </div>
                      )}

                      {filteredResults.projects.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                            <Folder className="w-4 h-4" /> Projects ({filteredResults.projects.length})
                          </h3>
                          {renderResults('project', filteredResults.projects, 10)}
                        </div>
                      )}
                    </>
                  )}

                  {/* Individual tabs */}
                  {tab === 'pages' && (
                    <div className="space-y-1">
                      {filteredResults.pages.length > 0 ? (
                        filteredResults.pages.map(page => (
                          <button
                            key={page.name}
                            onClick={() => handlePageNav(page.name)}
                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 rounded-lg text-left"
                          >
                            <LayoutDashboard className="w-8 h-8 p-1.5 rounded-lg bg-violet-100 text-violet-600" />
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-slate-900 truncate">{page.label}</p>
                              <p className="text-xs text-slate-500 truncate">{page.description}</p>
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="text-center py-8 text-slate-500">
                          <LayoutDashboard className="w-8 h-8 mx-auto mb-2 opacity-40" />
                          <p>Type to search pages</p>
                        </div>
                      )}
                    </div>
                  )}
                  {['all', 'people'].includes(tab) && memberSearch.isError && <div role="alert" className="flex flex-wrap items-center gap-2 text-sm">
                    <span>{profiles.length ? 'Could not load more people.' : 'Could not load people.'}</span>
                    <Button variant="outline" size="sm" onClick={() => memberSearch.isFetchNextPageError ? memberSearch.fetchNextPage() : memberSearch.refetch()}>Retry</Button>
                  </div>}
                  {tab === 'people' && renderResults('profile', profiles)}
                  {tab === 'missions' && renderResults('mission', filteredResults.missions, 100)}
                  {tab === 'circles' && renderResults('circle', filteredResults.circles, 100)}
                  {tab === 'offers' && renderResults('listing', filteredResults.listings, 100)}
                  {tab === 'events' && renderResults('event', filteredResults.events, 100)}
                  {tab === 'posts' && renderResults('post', filteredResults.posts, 100)}
                  {tab === 'projects' && renderResults('project', filteredResults.projects, 100)}

                  {/* No results */}
                  {activeCount === 0 && (query || tab === 'people' || hasActiveFilters) && tab !== 'pages' && !(tab === 'people' && memberSearch.isError) && (
                    <div className="text-center py-12">
                      <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500">
                        {tab === 'people' ? 'No people match this search. Try another name or clear your filters.' : query ? `No results found for “${query}”. Try a different search term.` : 'No results match these filters.'}
                      </p>
                    </div>
                  )}
                  
                  {/* Empty state - no query */}
                  {tab === 'all' && !query && !hasActiveFilters && totalResults === 0 && !memberSearch.isError && (
                    <div className="text-center py-12">
                      <Search className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500">Start typing to search across the platform.</p>
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        {APP_PAGES.slice(0, 12).map(page => (
                          <Badge
                            key={page.name}
                            variant="secondary"
                            className="cursor-pointer"
                            onClick={() => handlePageNav(page.name)}
                          >
                            {page.label}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Footer */}
        <div className="border-t p-3 bg-slate-50 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <div className="flex items-center gap-3">
            <span>{isLoading ? 'Searching…' : tab === 'people' && memberSearch.isError && !profiles.length ? 'People unavailable' : `${activeCount} results found`}</span>
            {sortBy !== 'relevance' && (
              <span className="text-violet-600">
                Sorted by {sortBy.replace('_', ' ')} ({sortOrder === 'asc' ? '↑' : '↓'})
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowAISuggestions(!showAISuggestions)}
              className={`flex items-center gap-1 ${showAISuggestions ? 'text-violet-600' : ''}`}
            >
              <Sparkles className="w-3 h-3" />
              AI suggestions {showAISuggestions ? 'on' : 'off'}
            </button>
            <div className="flex items-center gap-2">
              <kbd className="px-2 py-1 bg-white rounded border">⌘K</kbd>
              <span>to search</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}