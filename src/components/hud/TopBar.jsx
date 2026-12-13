import DeepDiveLauncher from '@/components/deepdive/DeepDiveLauncher';
import CanopyHint from '@/components/canopy/CanopyHint';
import LanguageSwitcher from '@/components/language/LanguageSwitcher';
import { useLanguage } from '@/components/language/LanguageProvider';
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { 
  Search,
  MessageCircle,
  User,
  Settings,
  Calendar,
  Sparkles,
  Crown,
  Shield,
  LogOut,
  Globe,
  HelpCircle,
  BookOpen,
  Lock,
  Heart,
  Users,
  ShoppingBag,
  Target,
  CircleDot,
  X,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  LayoutDashboard,
  PanelTopOpen,
  Pencil,
  GraduationCap
} from "lucide-react";
import NotificationBell from './NotificationBell';
import { TickerSetupButton } from '@/components/live/ActivityTicker';
import ModeHelpModal from './ModeHelpModal';
import WalkthroughModal from './WalkthroughModal';
import DatingMatchesPopup from './DatingMatchesPopup';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import MastersMessagesTicker from './MastersMessagesTicker';
import QuickStartGuideModal from '../onboarding/QuickStartGuideModal';
import SaintBrowser from '../browser/SaintBrowser';
import AdvancedSearchModal from '../search/AdvancedSearchModal';
import useMemberSearch, { isMemberDirectoryQuery, memberSearchPath } from '@/components/search/useMemberSearch';
import { searchAppPages } from '@/components/hud/sidebarSettingsSearch';
import RecentPageSearches from '@/components/search/RecentPageSearches';
import useRecentPageSearches from '@/components/search/useRecentPageSearches';
import GlobalTimerWidget from './GlobalTimerWidget';
import LiveBroadcastBanner from './LiveBroadcastBanner';
import FloatingNotesWidget from '../notes/FloatingNotesWidget';
import { format, parseISO } from "date-fns";
import CollapsedViewModeToggle from './CollapsedViewModeToggle';
import MatchScanPulse from './MatchScanPulse';

// Theme-aware mode icons
const MODE_ICONS = {
  command: {
    light: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/78a908ab8_lighttv.png',
    dark: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/dbc5c74f4_commandgreen.png',
    hacker: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/dbc5c74f4_commandgreen.png'
  },
  build: {
    light: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/b0460b6fc_lightbuild.png',
    dark: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/1c3eade4b_bulkddark.png',
    hacker: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/1c3eade4b_bulkddark.png'
  },
  teach: {
    light: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/5ec3e631c_lightteach.png',
    dark: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/888735e7a_teahsgreen.png',
    hacker: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/888735e7a_teahsgreen.png'
  },
  earn: {
    light: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/4f10b8c7d_lightearn.png',
    dark: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/2a92a8b82_earndark.png',
    hacker: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/2a92a8b82_earndark.png'
  }
};

const MODE_TABS = [
  { id: 'command', label: 'Command', page: 'CommandDeck' },
  { id: 'build', label: 'Build', page: 'Missions' },
  { id: 'teach', label: 'Teach', page: 'Studio' },
  { id: 'earn', label: 'Earn', page: 'Marketplace' },
];

export default function TopBar({ 
  mode,
  onModeChange,
  profile,
  currentUser,
  notifications = [],
  onSearch,
  onQuickCreate,
  onNotificationAction,
  sidebarCollapsed,
  isCollapsed,
  onToggleCollapse,
  isHidden,
  onToggleHidden,
  canopyControl,
  currentPageName,
  theme: themeProp,
  onThemeToggle
}) {
  const hideButton = useRef(null);
  const showButton = useRef(null);
  const restoreFocus = useRef(false);
  const toggleVisibility = event => {
    restoreFocus.current = event.detail === 0;
    onToggleHidden();
  };
  useLayoutEffect(() => {
    if (!restoreFocus.current) return;
    (isHidden ? showButton : hideButton).current?.focus();
    restoreFocus.current = false;
  }, [isHidden]);
  const [hideCompactIcons, setHideCompactIcons] = useState(false);
  const tickerOnly = isCollapsed && hideCompactIcons;
  const [searchQuery, setSearchQuery] = useState('');
  const searchHistory = useRecentPageSearches(searchQuery);
  const [searchFocused, setSearchFocused] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [helpMode, setHelpMode] = useState(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [quickStartOpen, setQuickStartOpen] = useState(false);
  const [isBoostActive, setIsBoostActive] = useState(false);
  const [datingSearching, setDatingSearching] = useState(false);
  const [browserOpen, setBrowserOpen] = useState(false);
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState(false);
  const [continuedSearchTab, setContinuedSearchTab] = useState(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const searchRef = useRef(null);
  const [currentTheme, setCurrentTheme] = useState('light');
  
  // Sync with prop or observe DOM
  useEffect(() => {
    if (themeProp) {
      setCurrentTheme(themeProp);
    }
  }, [themeProp]);
  
  // Track theme changes from DOM when no prop
  useEffect(() => {
    if (themeProp) return; // prop takes priority
    const updateTheme = () => {
      const theme = document.documentElement.getAttribute('data-theme') || 'light';
      setCurrentTheme(theme);
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [themeProp]);
  
  // Listen for boost activation event
  useEffect(() => {
    const handleBoostActivated = () => {
      setIsBoostActive(true);
    };
    
    // Check if boost is already active from profile data
    if (profile?.is_boosted || (profile?.boost_expires_at && new Date(profile.boost_expires_at) > new Date())) {
      setIsBoostActive(true);
    }
    
    window.addEventListener('boostActivated', handleBoostActivated);
    return () => window.removeEventListener('boostActivated', handleBoostActivated);
  }, [profile]);

  const { t } = useLanguage();


  // Check if user owns or is team member of a 5D Business Entity (single API call)
  const { data: myBusinessEntities = [] } = useQuery({
    queryKey: ['myBusinessEntities', currentUser?.email],
    queryFn: async () => {
      // Small delay to avoid competing with critical page-load queries
      await new Promise(r => setTimeout(r, 3000));
      const all = await base44.entities.BusinessEntity5D.list('-created_date', 100);
      return all.filter(e => 
        e.owner_id === currentUser.email || 
        e.team_member_ids?.includes(currentUser.email) || 
        e.team_roles?.some(r => r.user_id === currentUser.email)
      );
    },
    enabled: !!currentUser?.email,
    staleTime: 600000,
    gcTime: 1200000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: 2,
    retryDelay: (attempt) => Math.min(5000 * (attempt + 1), 15000),
  });

  const { data: unreadMessages = [] } = useQuery({
    queryKey: ['unreadMessages', currentUser?.email],
    queryFn: () => base44.entities.Message.filter({ to_user_id: currentUser.email, is_read: false }, '-created_date', 20),
    enabled: !!currentUser?.email,
    staleTime: 120000,
    refetchInterval: 180000, // Poll every 3 minutes
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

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
    { name: 'BusinessEntities', label: '5D Business Entities', description: '5D business directory' },
    { name: 'Advice', label: 'Advice', description: 'Ask & give advice' },
    { name: 'Teams', label: 'Teams', description: 'Team management' },
    { name: 'Videos', label: 'Videos', description: 'Video library' },
    { name: 'Mentorship', label: 'Mentorship', description: 'Mentorship sessions' },
  ];

  const browsingMembers = isMemberDirectoryQuery(searchQuery);
  const inlineMemberSearch = useMemberSearch({ search: searchQuery, enabled: !!searchQuery.trim() && !isCollapsed && !isHidden && !advancedSearchOpen });
  const searchProfilesLoading = inlineMemberSearch.isLoading;

  const { data: searchListings = [] } = useQuery({
    queryKey: ['topbarSearchListings'],
    queryFn: () => base44.entities.Listing.list('-created_date', 30),
    staleTime: 600000,
    gcTime: 1200000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const { data: searchMissions = [] } = useQuery({
    queryKey: ['topbarSearchMissions'],
    queryFn: () => base44.entities.Mission.list('-created_date', 30),
    staleTime: 600000,
    gcTime: 1200000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const { data: searchCircles = [] } = useQuery({
    queryKey: ['topbarSearchCircles'],
    queryFn: () => base44.entities.Circle.list('-created_date', 30),
    staleTime: 600000,
    gcTime: 1200000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  // Filter results based on query - use simple includes for broad matching
  const filterResults = (items, fields) => {
    if (browsingMembers || !searchQuery.trim()) return [];
    const term = searchQuery.toLowerCase().trim().replace(/^@/, '');
    return items.filter(item => 
      fields.some(f => item[f] && String(item[f]).toLowerCase().includes(term))
    ).slice(0, 8);
  };

  // Filter pages based on query - require at least 2 chars for pages
  const filteredPages = !browsingMembers && searchQuery.trim().length >= 2
    ? searchAppPages(APP_PAGES, searchQuery).slice(0, 5)
    : [];

  const filteredProfiles = browsingMembers ? inlineMemberSearch.rows : inlineMemberSearch.rows.slice(0, 8);
  const filteredListings = filterResults(searchListings, ['title', 'description', 'owner_name']);
  const filteredMissions = filterResults(searchMissions, ['title', 'description', 'objective']);
  const filteredCircles = filterResults(searchCircles, ['name', 'description']);

  const totalResults = filteredPages.length + filteredProfiles.length + filteredListings.length + filteredMissions.length + filteredCircles.length;

  // No need for click outside handler - onBlur handles it

  const handleResultClick = (type, item) => {
    setShowResults(false);
    setSearchQuery('');
    if (type === 'profile') {
      window.location.href = memberSearchPath(item);
    } else if (type === 'listing') {
      window.location.href = createPageUrl('ListingDetail') + `?id=${item.id}`;
    } else if (type === 'mission') {
      window.location.href = createPageUrl('MissionDetail') + `?id=${item.id}`;
    } else if (type === 'circle') {
      window.location.href = createPageUrl('Circles') + `?id=${item.id}`;
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    // Open advanced search modal with current query
    setAdvancedSearchOpen(true);
  };

  const handleSearchSelect = (type, item) => {
    if (type === 'profile') {
      window.location.href = createPageUrl('Profile') + `?id=${item.user_id}`;
    } else if (type === 'listing') {
      window.location.href = createPageUrl('ListingDetail') + `?id=${item.id}`;
    } else if (type === 'mission') {
      window.location.href = createPageUrl('MissionDetail') + `?id=${item.id}`;
    } else if (type === 'circle') {
      window.location.href = createPageUrl('Circles') + `?id=${item.id}`;
    } else if (type === 'event') {
      window.location.href = createPageUrl('EventDetail') + `?id=${item.id}`;
    } else if (type === 'project') {
      document.dispatchEvent(new CustomEvent('openProjectDetail', { detail: { project: item } }));
    }
  };

  return (<>
    {isHidden && <Button ref={showButton} id="show-app-topbar" type="button" variant="outline" size="icon"
      className="fixed right-[max(.5rem,env(safe-area-inset-right,0px))] top-[env(safe-area-inset-top,0px)] z-[10001] h-11 w-11"
      aria-label="Show top bar" title="Show top bar" aria-controls="app-topbar" aria-expanded={false} onClick={toggleVisibility}>
      <span data-topbar-restore-face className="contents"><ChevronDown aria-hidden="true" /></span>
    </Button>}
    <header id="app-topbar" className={cn(
      "fixed top-0 right-0 bg-white/80 backdrop-blur-lg border-b border-slate-200/60 flex items-center gap-2 md:gap-3 px-2 md:px-4 transition-all duration-300 scrollbar-hide",
      "nav-width-aware left-0",
      sidebarCollapsed ? "md:left-[var(--collapsed-nav-width)]" : "md:left-64 lg:left-[var(--expanded-nav-width)]",
      isCollapsed ? "h-10" : "h-14"
    )} hidden={isHidden} style={{ display: isHidden ? 'none' : undefined, zIndex: 9999, overflowX: 'auto', overflowY: 'visible' }}>
      {isCollapsed && <Button type="button" variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-inherit"
        aria-label={tickerOnly ? 'Show top bar icons' : 'Hide top bar icons'}
        title={tickerOnly ? 'Show top bar icons' : 'Hide icons and show only the Inspiration ticker'}
        aria-expanded={!tickerOnly} aria-controls="topbar-leading-controls topbar-trailing-controls"
        onClick={() => setHideCompactIcons(value => !value)}>
        {tickerOnly ? <ChevronRight aria-hidden="true" /> : <ChevronLeft aria-hidden="true" />}
      </Button>}
      <div id="topbar-leading-controls" className={tickerOnly ? '!hidden' : 'contents'}>
      <Button asChild variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-primary sm:hidden" title={t('Global Impact Dashboard')} aria-label={t('Global Impact Dashboard')}>
        <Link to="/GlobalImpactDashboard" aria-current={currentPageName === 'GlobalImpactDashboard' ? 'page' : undefined}><LayoutDashboard aria-hidden="true" /></Link>
      </Button>
      {currentUser && canopyControl && <CanopyHint label={canopyControl.expanded ? 'Close Command Canopy' : 'Open Command Canopy'}>
        <Button type="button" variant="outline" size="icon" className="h-8 w-8 shrink-0 border-current text-primary md:hidden"
          aria-label={canopyControl.expanded ? 'Close Command Canopy' : 'Open Command Canopy'}
          aria-expanded={canopyControl.expanded} aria-controls={canopyControl.expanded ? 'canopy-workspace' : undefined} onClick={canopyControl.toggle}>
          <PanelTopOpen aria-hidden="true" />
        </Button>
      </CanopyHint>}
      {/* Collapse/Expand Toggle */}
      <button
        type="button"
        data-topbar-collapse
        onClick={() => {
          // The inline results are anchored to the expanded bar. Hand them off before hiding it.
          if (!isCollapsed && searchQuery.trim() && !advancedSearchOpen) {
            searchHistory.remember(searchQuery);
            setContinuedSearchTab(filteredProfiles.length || browsingMembers ? 'people' : 'all');
            setAdvancedSearchOpen(true);
          }
          onToggleCollapse?.();
        }}
        className="flex items-center justify-center w-6 h-6 md:w-7 md:h-7 rounded-md hover:bg-slate-200/60 transition-colors shrink-0"
        style={{ zIndex: 10001, position: 'relative', pointerEvents: 'auto' }}
        title={isCollapsed ? "Expand top bar" : "Collapse top bar"}
      >
        {isCollapsed ? (
          <ChevronDown className="w-4 h-4 md:w-5 md:h-5 text-slate-500" style={{ pointerEvents: 'none' }} />
        ) : (
          <ChevronUp className="w-4 h-4 md:w-5 md:h-5 text-slate-500" style={{ pointerEvents: 'none' }} />
        )}
      </button>

      </div>
      {/* Masters Messages - shows when topbar is collapsed */}
      {isCollapsed && <MastersMessagesTicker />}

      <div id="topbar-trailing-controls" className={tickerOnly ? '!hidden' : 'contents'}>
      {/* Navigation buttons - shows when collapsed */}
      {isCollapsed && (
        <div className="flex items-center gap-1 mr-2">
          <Button
            variant="ghost"
            size="icon"
            className="w-7 h-7 rounded-lg hover:bg-slate-200/60"
            onClick={() => window.history.back()}
            title="Go back"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600" />
          </Button>
          <Link to={createPageUrl('CommandDeck')}>
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7 rounded-lg hover:bg-slate-200/60"
              title="Command Deck"
              data-tour-command-icon
            >
              <LayoutDashboard className="w-4 h-4 text-slate-600" />
            </Button>
          </Link>
        </div>
      )}
      
      {/* Theme dots - shows when collapsed */}
      {isCollapsed && (
        <div className="flex items-center gap-2 mr-2">
          {[
            { id: 'light', title: 'Light theme', activeRing: 'ring-amber-500', shadow: '0 0 6px rgba(245,158,11,0.4)' },
            { id: 'dark', title: 'Dark theme', className: 'bg-gradient-to-br from-slate-600 to-slate-900', activeRing: 'ring-[#00ff88]', shadow: '0 0 6px rgba(0,255,136,0.4)' },
            { id: 'hacker', title: 'Hacker theme', className: 'bg-[#00ff00]', activeRing: 'ring-[#00ff00]', shadow: '0 0 8px rgba(0,255,0,0.5)' },
          ].map(t => (
            <button
              key={t.id}
              data-theme-swatch={t.id}
              onClick={() => {
                localStorage.setItem('theme', t.id);
                document.documentElement.setAttribute('data-theme', t.id);
                setCurrentTheme(t.id);
                if (onThemeToggle) {
                  onThemeToggle(t.id);
                } else {
                  window.dispatchEvent(new CustomEvent('themeChange', { detail: { theme: t.id } }));
                }
              }}
              className={cn(
                "w-5 h-5 rounded-full transition-all",
                t.className,
                currentTheme === t.id 
                  ? `ring-2 ring-offset-1 ${t.activeRing}` 
                  : "hover:ring-2 hover:ring-offset-1 hover:ring-slate-400"
              )}
              style={{ boxShadow: currentTheme === t.id ? t.shadow : 'none' }}
              title={t.title}
            />
          ))}
        </div>
      )}
      
      {/* View Mode Toggle - shows when collapsed */}
      {isCollapsed && <CollapsedViewModeToggle />}
      {/* Mode Selector - hidden when collapsed */}
      <div className={cn(
        "flex items-center gap-0.5 bg-slate-100/80 rounded-xl p-1 transition-all duration-300 shrink-0",
        isCollapsed && "!hidden"
      )} data-no-top>
        {MODE_TABS.map((tab) => {
          const iconUrl = MODE_ICONS[tab.id]?.[currentTheme] || MODE_ICONS[tab.id]?.light;
          return (
            <div key={tab.id} className="flex items-center group relative">
              <button
                onClick={() => {
                  if (tab.page) {
                    window.location.href = createPageUrl(tab.page);
                  } else {
                    onModeChange?.(tab.id);
                  }
                }}
                className={cn(
                  "p-1 rounded-lg transition-all flex items-center justify-center relative",
                  mode === tab.id 
                    ? "bg-white/90 shadow-sm ring-1 ring-violet-200" 
                    : "hover:bg-white/50"
                )}
                title={t(tab.label)}
                data-tour-command-icon={tab.id === 'command' ? '' : undefined}
              >
                <img 
                  src={iconUrl} 
                  alt={t(tab.label)}
                  className="object-contain topbar-mode-icon w-8 h-8 md:w-9 md:h-9"
                  style={{
                    ...(currentTheme === 'hacker' ? { filter: 'grayscale(100%) brightness(1.5) sepia(100%) hue-rotate(70deg) saturate(800%)' } : {})
                  }}
                />
                {/* Hover tooltip with label */}
                <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                  {t(tab.label)}
                </span>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setHelpMode(tab.id);
                }}
                className="p-0.5 rounded-full hover:bg-slate-200 transition-colors -ml-1 opacity-0 group-hover:opacity-100"
                title={t('Learn about {title}', { title: t(tab.label) })}
              >
                <HelpCircle className="w-3 h-3 text-slate-400 hover:text-violet-600" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Mode Help Modal */}
      <ModeHelpModal
        open={!!helpMode}
        onClose={() => setHelpMode(null)}
        mode={helpMode || 'command'}
      />

      <Button asChild variant="ghost" size="icon" className="hidden h-8 w-8 shrink-0 text-primary sm:inline-flex" title={t('Global Impact Dashboard')} aria-label={t('Global Impact Dashboard')}>
        <Link to="/GlobalImpactDashboard" aria-current={currentPageName === 'GlobalImpactDashboard' ? 'page' : undefined}><LayoutDashboard aria-hidden="true" /></Link>
      </Button>

      <DeepDiveLauncher />
      {/* Search - hidden when collapsed */}
      <div ref={searchRef} className={cn(
        "flex-1 max-w-sm min-w-[9rem] relative transition-all duration-300 hidden sm:block mx-2",
        isCollapsed && "!hidden"
      )} data-no-top style={{ zIndex: 9998 }} {...searchHistory.focusProps}>
        <form onSubmit={event => { searchHistory.remember(searchQuery); handleSearch(event); }}>
          <div className={cn(
            "relative transition-all duration-300",
            searchFocused && "scale-[1.02]"
          )}>
            <button
              type="button"
              onClick={() => setAdvancedSearchOpen(true)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 hover:text-violet-600 transition-colors cursor-pointer z-10"
              title="Open advanced search"
            >
              <Search className="w-4 h-4" />
            </button>
            <input
              type="text"
              placeholder={t(searchFocused || searchQuery ? 'Search people, offers, missions...' : 'Enter deep search...')}
              className={cn('flex h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 py-1 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus:bg-white md:text-sm', searchQuery.trim().length >= 3 ? 'pr-16' : 'pr-10')}
              value={searchQuery}
              onChange={(e) => {
                console.log('[SEARCH] Input changed:', e.target.value);
                setSearchQuery(e.target.value);
              }}
              onFocus={() => {
                console.log('[SEARCH] Input focused');
                setSearchFocused(true);
              }}
              onBlur={(e) => {
                console.log('[SEARCH] Input blurred');
                // Delay hiding to allow clicks on results
                setTimeout(() => {
                  setSearchFocused(false);
                }, 300);
              }}
            />
            {searchQuery.trim().length >= 3 && <Link to={`/Intelligence?objective=${encodeURIComponent(searchQuery.trim().slice(0, 400))}`} onClick={() => { setSearchQuery(''); setShowResults(false); }} className="absolute right-9 top-1/2 -translate-y-1/2 text-primary" title="Research in Saint Intelligence" aria-label="Research in Saint Intelligence"><Sparkles className="h-4 w-4" /></Link>}
            {searchQuery && (
              <button
                type="button"
                onClick={() => { setSearchQuery(''); setShowResults(false); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

        {/* Inline Results Dropdown - always visible when there's a query */}
        {searchQuery.length > 0 && !advancedSearchOpen && (
          <div 
            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border-2 border-violet-300 max-h-96 overflow-y-auto"
            style={{ zIndex: 999999, pointerEvents: 'auto', minHeight: '100px' }}
            onMouseDown={(e) => e.preventDefault()}
          >
            {browsingMembers ? <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b bg-popover px-3 py-2 text-popover-foreground">
              <span className="text-sm font-semibold">{inlineMemberSearch.isSuccess ? `${inlineMemberSearch.total} members` : 'Members'}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => setAdvancedSearchOpen(true)}>Filter members</Button>
            </div> : <RecentPageSearches inline suggestions={searchHistory.suggestions} onSelect={setSearchQuery} />}
            {searchProfilesLoading && totalResults === 0 ? (
              <div className="p-6 text-center text-slate-500">
                <div className="w-6 h-6 border-2 border-violet-300 border-t-violet-600 rounded-full animate-spin mx-auto mb-2" />
                <p className="text-sm">Searching...</p>
              </div>
            ) : totalResults === 0 ? (
              <div className="p-6 text-center text-slate-500">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p>{inlineMemberSearch.isError ? 'People search is unavailable.' : browsingMembers ? 'No members to display.' : `No results found for “${searchQuery}”`}</p>
              </div>
            ) : (
              <div className="py-2">
                {/* Pages section */}
                {filteredPages.length > 0 && (
                  <div>
                    <p className="px-3 py-1 text-xs font-semibold text-slate-500 uppercase">Pages</p>
                    {filteredPages.map(page => (
                      <button
                        key={page.name}
                        onClick={() => {
                          setShowResults(false);
                          setSearchQuery('');
                          searchHistory.remember(searchQuery);
                          window.location.href = createPageUrl(page.name);
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 text-left"
                      >
                        <LayoutDashboard className="w-8 h-8 p-1.5 rounded-lg bg-violet-100 text-violet-600" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">{t(page.label)}</p>
                          <p className="text-xs text-slate-500 truncate">{page.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {filteredProfiles.length > 0 && (
                  <div>
                    <p className="px-3 py-1 text-xs font-semibold text-slate-500 uppercase">People</p>
                    {filteredProfiles.map(p => (
                      <button
                        key={p.id}
                        onClick={() => handleResultClick('profile', p)}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 text-left"
                      >
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={p.avatar_url} />
                          <AvatarFallback>{p.display_name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">{p.display_name}</p>
                          <p className="text-xs text-slate-500 truncate">@{p.handle} {p.sa_number && `• SA#${p.sa_number}`}</p>
                        </div>
                        <Users className="w-4 h-4 text-slate-400" />
                      </button>
                    ))}
                  </div>
                )}

                {filteredListings.length > 0 && (
                  <div>
                    <p className="px-3 py-1 text-xs font-semibold text-slate-500 uppercase mt-2">Offers</p>
                    {filteredListings.map(l => (
                      <button
                        key={l.id}
                        onClick={() => handleResultClick('listing', l)}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 text-left"
                      >
                        <ShoppingBag className="w-8 h-8 p-1.5 rounded-lg bg-emerald-100 text-emerald-600" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">{l.title}</p>
                          <p className="text-xs text-slate-500">{l.is_free ? 'Free' : `$${l.price_amount}`}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {filteredMissions.length > 0 && (
                  <div>
                    <p className="px-3 py-1 text-xs font-semibold text-slate-500 uppercase mt-2">Missions</p>
                    {filteredMissions.map(m => (
                      <button
                        key={m.id}
                        onClick={() => handleResultClick('mission', m)}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 text-left"
                      >
                        <Target className="w-8 h-8 p-1.5 rounded-lg bg-amber-100 text-amber-600" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">{m.title}</p>
                          <p className="text-xs text-slate-500">{m.participant_count || 0} joined</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {filteredCircles.length > 0 && (
                  <div>
                    <p className="px-3 py-1 text-xs font-semibold text-slate-500 uppercase mt-2">Circles</p>
                    {filteredCircles.map(c => (
                      <button
                        key={c.id}
                        onClick={() => handleResultClick('circle', c)}
                        className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-50 text-left"
                      >
                        <CircleDot className="w-8 h-8 p-1.5 rounded-lg bg-blue-100 text-blue-600" />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-900 truncate">{c.name}</p>
                          <p className="text-xs text-slate-500">{c.member_count || 0} members</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {browsingMembers && inlineMemberSearch.hasNextPage && <Button type="button" variant="ghost" className="w-full" disabled={inlineMemberSearch.isFetchingNextPage} onClick={() => inlineMemberSearch.fetchNextPage()}>
              {inlineMemberSearch.isFetchingNextPage ? 'Loading…' : inlineMemberSearch.isFetchNextPageError ? 'Retry loading members' : `Load more members (${filteredProfiles.length} of ${inlineMemberSearch.total})`}
            </Button>}
            {/* View All button */}
            {!browsingMembers && totalResults > 0 && (
              <button
                onClick={() => {
                  setAdvancedSearchOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-3 border-t border-slate-100 text-sm font-medium text-violet-600 hover:bg-violet-50 transition-colors"
              >
                <Search className="w-4 h-4" />
                View All Results →
              </button>
            )}
          </div>
        )}
      </div>

      {/* Actions - always visible, compact on mobile */}
      <div className={cn(
        "flex items-center transition-all duration-300 ml-auto flex-shrink-0 relative",
        isCollapsed ? "gap-0.5" : "gap-1 md:gap-2"
      )} style={{ zIndex: 10000 }}>
        {/* Live Broadcast Indicator */}
        <LiveBroadcastBanner />

        {/* Global Timer Widget */}
        {currentUser && (
          <GlobalTimerWidget currentUser={currentUser} currentPageName={currentPageName} />
        )}

        <Button asChild variant="ghost" size="icon" className="rounded-xl shrink-0" title={t('My Guide')}>
          <Link to="/MyGuide" aria-label={t('My Guide')} aria-current={currentPageName === 'MyGuide' ? 'page' : undefined}><span aria-hidden="true" className="text-lg leading-none">🔮</span></Link>
        </Button>

        {/* SaintBrowser */}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setBrowserOpen(true)}
          className="rounded-xl relative group hidden md:flex w-8 h-8 md:w-9 md:h-9" 
          title="SaintBrowser"
        >
          <div className="w-5 h-5 md:w-6 md:h-6 rounded-lg bg-gradient-to-br from-lime-400 to-emerald-500 flex items-center justify-center">
            <Globe className="w-3 h-3 md:w-3.5 md:h-3.5 text-black" />
          </div>
          <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            SaintBrowser
          </span>
        </Button>

        <LanguageSwitcher />

        {/* Dating Heart Button - opens dating popup (hidden if user opted out) */}
        {!profile?.dating_opt_out && (
          <Button 
            variant="ghost" 
            size="icon" 
            className="rounded-xl relative group w-8 h-8 md:w-9 md:h-9 p-0" 
            title="Dating Matches"
            disabled={datingSearching}
            onClick={() => {
              setDatingSearching(true);
              // Show loading briefly then open popup
              setTimeout(() => {
                setDatingSearching(false);
                document.dispatchEvent(new CustomEvent('openDatingPopup'));
              }, 600);
              // Clear pulse on click if auto-scan had new matches
              if (profile?.auto_scan_prefs?.new_matches_count > 0 && profile?.id) {
                base44.entities.UserProfile.update(profile.id, {
                  auto_scan_prefs: { ...profile.auto_scan_prefs, new_matches_count: 0 }
                }).catch(() => {});
              }
            }}
          >
            {datingSearching ? (
              <div className="w-5 h-5 md:w-6 md:h-6 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center" style={{ boxShadow: '0 0 15px rgba(236, 72, 153, 0.8)' }}>
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="relative w-5 h-5 md:w-6 md:h-6 rounded-full bg-gradient-to-br from-pink-400 to-rose-500 flex items-center justify-center animate-pulse" style={{ boxShadow: '0 0 10px rgba(236, 72, 153, 0.5)' }}>
                <Heart className="w-3 h-3 md:w-3.5 md:h-3.5 text-white fill-white" />
                {/* Auto-scan pulse indicator */}
                {profile?.auto_scan_prefs?.enabled && profile?.auto_scan_prefs?.notify_mode === 'pulse' && (
                  <MatchScanPulse count={profile?.auto_scan_prefs?.new_matches_count || 0} variant="dot" />
                )}
              </div>
            )}
            {/* Auto-scan badge indicator (notification mode) */}
            {!datingSearching && profile?.auto_scan_prefs?.enabled && profile?.auto_scan_prefs?.notify_mode === 'notification' && (profile?.auto_scan_prefs?.new_matches_count || 0) > 0 && (
              <MatchScanPulse count={profile.auto_scan_prefs.new_matches_count} variant="badge" className="absolute -top-1 -right-1" />
            )}
            <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden md:block">
              {datingSearching ? 'Searching...' : 'Dating Matches'}
            </span>
          </Button>
        )}

        {/* Notes */}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setNotesOpen(prev => !prev)}
          className="rounded-xl relative group w-8 h-8 md:w-9 md:h-9" 
          title="Notes (Ctrl+Shift+N)"
        >
          <Pencil className="w-4 h-4 md:w-5 md:h-5 text-slate-600" />
          <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden md:block">
            Notes
          </span>
        </Button>

        <Link to={createPageUrl('DailyOps')} className="hidden md:block">
          <Button variant="ghost" size="icon" className="rounded-xl relative group w-8 h-8 md:w-9 md:h-9" title="Calendar">
            <Calendar className="w-4 h-4 md:w-5 md:h-5 text-slate-600" />
            <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
              Calendar
            </span>
          </Button>
        </Link>
        {/* Messages Dropdown */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative group w-8 h-8 md:w-9 md:h-9" title="Messages" style={{ zIndex: 10001, pointerEvents: 'auto' }} onDoubleClick={() => { window.location.href = createPageUrl('Messages'); }}>
              <MessageCircle className="w-4 h-4 md:w-5 md:h-5 text-slate-600" />
              {unreadMessages.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 md:w-5 md:h-5 flex items-center justify-center text-[10px] md:text-xs font-bold text-white bg-rose-500 rounded-full">
                  {unreadMessages.length > 9 ? '9+' : unreadMessages.length}
                </span>
              )}
              <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-slate-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden md:block">
                Messages
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[calc(100vw-1rem)] md:w-96 max-w-96 p-0 dark:bg-slate-800 dark:border-slate-700" style={{ zIndex: 10002, backgroundColor: 'rgba(255, 255, 255, 0.87)' }}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">Messages</h3>
              <div className="flex items-center gap-2">
                {unreadMessages.length > 0 && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs h-7 text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                    onClick={async () => {
                      // Mark all as read
                      try {
                        await Promise.all(unreadMessages.map(m => 
                          base44.entities.Message.update(m.id, { is_read: true })
                        ));
                      } catch (err) {
                        console.error('Failed to mark messages as read:', err);
                      }
                    }}
                  >
                    <X className="w-3 h-3 mr-1" />
                    Clear All
                  </Button>
                )}
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs h-7 text-violet-600 hover:text-violet-700 hover:bg-violet-50"
                  onClick={() => window.location.href = createPageUrl('Messages')}
                >
                  <MessageCircle className="w-3 h-3 mr-1" />
                  View All
                </Button>
              </div>
            </div>
            <ScrollArea className="h-96">
              {unreadMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
                  <MessageCircle className="w-10 h-10 mb-3 opacity-50" />
                  <p className="text-sm">No unread messages</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-700">
                  {unreadMessages.slice(0, 10).map((msg) => (
                    <div 
                      key={msg.id}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors"
                      onClick={() => {
                        // Open floating chat with this user
                        document.dispatchEvent(new CustomEvent('openFloatingChat', {
                          detail: {
                            recipientId: msg.from_user_id,
                            recipientName: msg.from_name,
                            recipientAvatar: msg.from_avatar
                          }
                        }));
                      }}
                    >
                      <Avatar 
                        className="w-10 h-10 shrink-0 cursor-pointer hover:ring-2 hover:ring-violet-400 transition-all"
                        onClick={(e) => {
                          e.stopPropagation();
                          // Open floating chat when clicking avatar
                          document.dispatchEvent(new CustomEvent('openFloatingChat', {
                            detail: {
                              recipientId: msg.from_user_id,
                              recipientName: msg.from_name,
                              recipientAvatar: msg.from_avatar
                            }
                          }));
                        }}
                      >
                        <AvatarImage src={msg.from_avatar} />
                        <AvatarFallback className="bg-violet-100 text-violet-600 text-xs dark:bg-violet-900/30 dark:text-violet-400">
                          {msg.from_name?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {msg.from_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {msg.content}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                          {msg.created_date && format(parseISO(msg.created_date), 'MMM d, h:mm a')}
                        </p>
                      </div>
                      <div className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-2" />
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </PopoverContent>
        </Popover>


        <TickerSetupButton />
        {/* Notifications */}
        <NotificationBell 
          notifications={notifications} 
          onAction={onNotificationAction}
        />



        {currentUser && canopyControl && <CanopyHint label={canopyControl.expanded ? 'Close Command Canopy' : 'Open Command Canopy'}>
          <Button type="button" variant="outline" size="sm" className="hidden h-8 shrink-0 gap-1.5 border-current px-2.5 font-semibold text-primary hover:text-accent-foreground md:inline-flex"
            aria-label={canopyControl.expanded ? 'Close Command Canopy' : 'Open Command Canopy'}
            aria-expanded={canopyControl.expanded} aria-controls={canopyControl.expanded ? 'canopy-workspace' : undefined}
            onClick={canopyControl.toggle}>
            <PanelTopOpen aria-hidden="true" />
            Canopy
          </Button>
        </CanopyHint>}

        {/* Profile Menu / Auth */}
        {currentUser ? (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                className="h-8 md:h-10 px-1 md:px-2 gap-1 md:gap-2 rounded-xl"
                style={{ zIndex: 10001, pointerEvents: 'auto' }}
                onDoubleClick={() => {
                  if (currentUser?.role === 'admin' || currentUser?.role === 'coordinator') {
                    window.location.href = createPageUrl('Admin');
                  }
                }}
              >
                <div className={cn(
                  "relative",
                  isBoostActive && "animate-pulse"
                )}>
                  {/* Glowing ring when boost is active */}
                  {isBoostActive && (
                    <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-400 opacity-75 blur-sm animate-spin-slow" style={{ animationDuration: '3s' }} />
                  )}
                  <Avatar className={cn(
                    "w-7 h-7 md:w-8 md:h-8 relative",
                    isBoostActive && "ring-2 ring-amber-400 ring-offset-2 ring-offset-white"
                  )}>
                    {profile?.avatar_url && (
                      <AvatarImage 
                        src={profile.avatar_url} 
                        alt={profile?.display_name || ''} 
                      />
                    )}
                    <AvatarFallback className="bg-violet-100 text-violet-600 text-sm">
                      {(profile?.display_name || currentUser?.full_name || 'U').charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                </div>

                {isBoostActive && (
                  <Badge className="bg-gradient-to-r from-amber-400 to-yellow-400 text-white text-[10px] px-1.5 animate-pulse">
                    BOOSTED
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent 
              align="end" 
              sideOffset={12}
              id="topbar-profile-menu"
              aria-label="Profile menu"
              style={{ zIndex: 99999 }}
              className="w-72 bg-white dark:bg-[#050505] border border-slate-200 dark:border-[#00ff88] shadow-xl dark:shadow-[0_0_20px_rgba(0,255,136,0.3)] animate-in slide-in-from-right-2 duration-200 p-0 max-h-[calc(100vh-80px)] overflow-y-auto"
            >
              {/* Admin/Coordinator Dashboard Banner - TOP OF MENU */}
              {(currentUser?.role === 'admin' || currentUser?.role === 'coordinator') && (
                <div 
                  className="block bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-3 cursor-pointer"
                  onClick={() => { window.location.href = createPageUrl('Admin'); }}
                >
                  <div className="flex items-center gap-3 text-white font-bold hover:opacity-90 transition-opacity">
                    <Shield className="w-5 h-5" />
                    <span>{currentUser?.role === 'admin' ? '🔐 ADMIN DASHBOARD' : '🔐 COORDINATOR DASHBOARD'}</span>
                  </div>
                </div>
              )}

              {/* Avatar Card Header */}
              <div className="relative flex flex-col items-center py-5 px-4 border-b border-slate-100 dark:border-slate-800">
                <Avatar className="w-16 h-16 mb-3 ring-2 ring-violet-100 dark:ring-violet-900">
                  <AvatarImage src={profile?.avatar_url} alt={profile?.display_name || ''} />
                  <AvatarFallback className="bg-violet-100 text-violet-600 text-xl">
                    {(profile?.display_name || currentUser?.full_name || 'U').charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <p className="font-semibold text-slate-900 dark:text-white text-base">
                  {profile?.display_name || currentUser?.full_name}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {currentUser?.email}
                </p>
                {profile?.sa_number && (
                  <p className="text-xs text-violet-600 dark:text-violet-400 mt-1 font-medium">
                    SA# {profile.sa_number}
                  </p>
                )}
              </div>

              {/* Menu Items */}
              <ScrollArea className="max-h-[60vh]">
                <div className="py-2">
                  <DropdownMenuItem onClick={() => { window.location.href = createPageUrl('Profile'); }} className="flex items-center gap-3 px-4 py-2.5 cursor-pointer">
                    <User className="w-4 h-4 text-slate-500" />
                    <span>My Dashboard/Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => document.dispatchEvent(new CustomEvent('pinDockItem', { detail:{ path:window.location.pathname + window.location.search + window.location.hash, title:(currentPageName || 'Current page').replace(/([a-z])([A-Z])/g, '$1 $2') } }))} className="hidden items-center gap-3 px-4 py-2.5 md:flex">
                    <PanelTopOpen className="w-4 h-4" />
                    <span>Pin this page to Dock</span>
                  </DropdownMenuItem>
                  {myBusinessEntities.length > 0 && myBusinessEntities.map(biz => (
                    <DropdownMenuItem key={biz.id} asChild>
                      <Link to={createPageUrl('BusinessEntityProfile') + `?id=${biz.id}`} className="flex items-center gap-3 px-4 py-2.5">
                        <Globe className="w-4 h-4 text-emerald-500" />
                        <span className="truncate">{biz.name || '5D Business'}</span>
                        {biz.owner_id === currentUser?.email ? (
                          <Badge className="ml-auto bg-violet-100 text-violet-700 text-[10px] px-1.5">Owner</Badge>
                        ) : (
                          <Badge className="ml-auto bg-emerald-100 text-emerald-700 text-[10px] px-1.5">Team</Badge>
                        )}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuItem asChild>
                    <Link to={createPageUrl('Settings')} className="flex items-center gap-3 px-4 py-2.5">
                      <Settings className="w-4 h-4 text-slate-500" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setQuickStartOpen(true)} className="flex items-center gap-3 px-4 py-2.5 text-violet-600 font-medium">
                    <Sparkles className="w-4 h-4" />
                    <span>Quick Start Guide</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => document.dispatchEvent(new CustomEvent('openLearnPopup'))} className="flex items-center gap-3 px-4 py-2.5 text-amber-600 font-medium">
                    <GraduationCap className="w-4 h-4" />
                    <span>Learn & Earn</span>
                  </DropdownMenuItem>
                </div>

                <DropdownMenuSeparator className="my-0" />

                <div className="py-2">
                  <DropdownMenuItem asChild>
                    <Link to={createPageUrl('UserGuide')} className="flex items-center gap-3 px-4 py-2.5">
                      <BookOpen className="w-4 h-4 text-slate-500" />
                      <span>User Guide</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setWalkthroughOpen(true)} className="flex items-center gap-3 px-4 py-2.5">
                    <BookOpen className="w-4 h-4 text-slate-500" />
                    <span>Walkthrough</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={createPageUrl('FAQ')} className="flex items-center gap-3 px-4 py-2.5">
                      <HelpCircle className="w-4 h-4 text-slate-500" />
                      <span>Help / FAQ</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setPrivacyOpen(true)} className="flex items-center gap-3 px-4 py-2.5">
                    <Lock className="w-4 h-4 text-slate-500" />
                    <span>Privacy & Data</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={createPageUrl('Terms')} className="flex items-center gap-3 px-4 py-2.5">
                      <Shield className="w-4 h-4 text-slate-500" />
                      <span>Terms & Conditions</span>
                    </Link>
                  </DropdownMenuItem>
                </div>

                {/* Admin/Coordinator Dashboard - show for admin and coordinator users */}
                {(currentUser?.role === 'admin' || currentUser?.role === 'coordinator') && (
                  <>
                    <DropdownMenuSeparator className="my-0" />
                    <div className="py-2 bg-violet-50 dark:bg-violet-900/20">
                      <DropdownMenuItem onClick={() => { window.location.href = createPageUrl('Admin'); }} className="flex items-center gap-3 px-4 py-2.5 text-violet-600 font-semibold cursor-pointer">
                        <Shield className="w-4 h-4" />
                        <span>{currentUser?.role === 'admin' ? '⚡ Admin Dashboard' : '⚡ Coordinator Dashboard'}</span>
                      </DropdownMenuItem>
                    </div>
                  </>
                )}

              </ScrollArea>
              {/* Logout - ALWAYS visible outside ScrollArea */}
              <div className="border-t border-slate-200 dark:border-slate-700 bg-rose-50 dark:bg-rose-950/30 sticky bottom-0">
                <DropdownMenuItem onClick={() => base44.auth.logout(createPageUrl('Landing'))} className="flex items-center gap-3 px-4 py-3 text-rose-600 dark:text-rose-400 font-medium hover:bg-rose-100 dark:hover:bg-rose-900/50">
                  <LogOut className="w-5 h-5" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => base44.auth.redirectToLogin(createPageUrl('Onboarding'))}
              className="bg-violet-600 hover:bg-violet-700 rounded-xl"
            >
              Sign In
            </Button>
          </div>
        )}
      </div>
      </div>
      <Button ref={hideButton} type="button" variant="ghost" size="icon"
        className={cn('shrink-0 max-md:relative max-md:right-[10px]', tickerOnly && 'ml-auto')} aria-label="Hide top bar" title="Hide top bar"
        aria-controls="app-topbar" aria-expanded={true} onClick={toggleVisibility}>
        <ChevronUp aria-hidden="true" />
      </Button>
      {/* Privacy Modal */}
      <Dialog open={privacyOpen} onOpenChange={setPrivacyOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Lock className="w-5 h-5 text-violet-600" />
              Privacy & Data Ownership
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[65vh] pr-4">
            <div className="space-y-6 text-sm">
              <p className="text-slate-600">
                SaintAgent prioritizes your privacy and data ownership in ways traditional social platforms don't:
              </p>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-violet-50 border border-violet-100">
                  <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-violet-600" />
                    Privacy & Data Control
                  </h3>
                  <ul className="space-y-1.5 text-slate-600">
                    <li>• Your data stays yours—SaintAgent doesn't mine, sell, or monetize your personal information</li>
                    <li>• No algorithmic manipulation or surveillance capitalism model</li>
                    <li>• You control what you share and with whom</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                  <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-600" />
                    Decentralized Architecture
                  </h3>
                  <ul className="space-y-1.5 text-slate-600">
                    <li>• Built on decentralized principles, reducing single-point-of-failure risks</li>
                    <li>• Not controlled by a single corporate entity harvesting user data for ad revenue</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 border border-amber-100">
                  <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    Transparent Business Model
                  </h3>
                  <ul className="space-y-1.5 text-slate-600">
                    <li>• Revenue comes from value-added services, not from selling your attention and data to advertisers</li>
                    <li>• No hidden data collection or opaque terms of service</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                  <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <User className="w-4 h-4 text-blue-600" />
                    Community-Owned
                  </h3>
                  <ul className="space-y-1.5 text-slate-600">
                    <li>• Designed for genuine collaboration and skill-sharing through the marketplace</li>
                    <li>• Focus on peer-to-peer value exchange rather than engagement addiction</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-rose-50 border border-rose-100">
                  <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-rose-600" />
                    No Surveillance Advertising
                  </h3>
                  <ul className="space-y-1.5 text-slate-600">
                    <li>• Unlike other platforms' tracking across the web, SaintAgent doesn't follow you around the internet</li>
                    <li>• No psychological profiling or micro-targeted manipulation</li>
                  </ul>
                </div>
              </div>

              <p className="text-slate-700 font-medium text-center pt-4 border-t">
                SaintAgent represents a fundamentally different approach: a platform that serves its users rather than treating them as the product.
              </p>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
      
      {/* Walkthrough Modal */}
      <WalkthroughModal open={walkthroughOpen} onClose={() => setWalkthroughOpen(false)} />
      
      {/* Quick Start Guide Modal */}
      <QuickStartGuideModal open={quickStartOpen} onOpenChange={setQuickStartOpen} />
      
      {/* SaintBrowser Modal */}
      <SaintBrowser open={browserOpen} onClose={() => setBrowserOpen(false)} />
      
      {/* Notes Widget */}
      {notesOpen && <FloatingNotesWidget isOpen={notesOpen} onClose={() => setNotesOpen(false)} />}
      
      {/* Advanced Search Modal */}
      <AdvancedSearchModal
        open={advancedSearchOpen}
        continuedTab={continuedSearchTab}
        onClose={() => {
          setAdvancedSearchOpen(false);
          setContinuedSearchTab(null);
          setSearchQuery('');
        }}
        onSelect={handleSearchSelect}
        initialQuery={searchQuery}
      />
    </header>
  </>);
}