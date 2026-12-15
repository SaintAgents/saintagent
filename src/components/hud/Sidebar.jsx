import React, { useState } from 'react';
import { useLanguage } from '@/components/language/LanguageProvider';
import SidebarResizeHandle from '@/components/hud/SidebarResizeHandle';
import SurfaceHeroLayer from '@/components/hero/SurfaceHeroLayer';
import { openSurfaceHero } from '@/components/hero/surfaceHeroSettings';
import { isTourPreview } from '@/components/tour/tourPreviewTargets';
import AnimatedBrandLogo from '@/components/hud/AnimatedBrandLogo';
import ActivityTicker from '@/components/live/ActivityTicker';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import FloatingPanel from '@/components/hud/FloatingPanel';
import { getRPRank, RP_LADDER } from '@/components/reputation/rpUtils';
import SidebarLeaderboard from '@/components/hud/SidebarLeaderboard';
import SidebarPageSearch from '@/components/hud/SidebarPageSearch';
import { betaFeedbackAliases } from '@/components/hud/sidebarSettingsSearch';
import SidebarNavFooter from '@/components/hud/SidebarNavFooter';
import DetachedSidebarIcons from '@/components/hud/DetachedSidebarIcons';
import SidebarQuickAccess from '@/components/hud/SidebarQuickAccess';
import SidebarMemberInfo from '@/components/hud/SidebarMemberInfo';
import SidebarGroupFlyout from '@/components/hud/SidebarGroupFlyout';
import useSidebarNavigation from '@/components/hud/useSidebarNavigation';
import useSidebarSectionSizes from '@/components/hud/useSidebarSectionSizes';
import SidebarSectionSizer from '@/components/hud/SidebarSectionSizer';
import BookmarkNavTab from '@/components/hud/BookmarkNavTab';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { 
  LayoutDashboard,
  Image as ImageIcon,
  Users,
  Calendar,
  Target,
  ShoppingBag,
  Radio,
  Mic,
  CircleDot,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  MessageCircle,
  Wifi,
  Moon,
  Focus,
  Trophy,
  Crown,
  TrendingUp,
  ExternalLink,
  Sun,
  Folder,
  Lock,
  Info,
  User,
  Terminal,
  Share2,
  Maximize2,
  Move,
  PanelLeft,
  Zap,
  Star,
  Ban,
  Waves,
  Cloud,
  Shield,
  Eye,
  EyeOff,
  Orbit,
  Smile,
  Newspaper,
  BookOpen,
  Coins,
  Ticket,
  Globe,
  Play,
  FileText,
  Key,
  Medal,
  IterationCcw,
  Paintbrush,
  Palette,
  Quote,
  CircleAlert,
  Building2,
  ClipboardCheck
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { getStoredViewMode, isNavItemVisible } from './DeckViewModeSelector';


// Flat lookup for all nav items
const ALL_NAV_ITEMS = {
  command: { id: 'command', label: 'Command Deck', Icon: LayoutDashboard, page: 'CommandDeck', hint: 'Your main dashboard and overview' },
  observation: { id: 'observation', label: 'Observation Deck', Icon: Eye, page: 'ObservationDeck', hint: 'Monitor saved pages across six decks' },
  watchlist: { id: 'watchlist', label: 'Watchlist', Icon: Eye, page: 'Watchlist', hint: 'See updates on watched records' },
  documentvault: { id: 'documentvault', label: 'Document Vault', Icon: Folder, page: 'DocumentVault', hint: 'Browse and organize shared documents' },
  saveditems: { id: 'saveditems', label: 'Saved Items', Icon: Folder, page: 'SavedItems', hint: 'Open saved references and research' },
  intelligence: { id: 'intelligence', label: 'Saint Intelligence', Icon: BookOpen, page: 'Intelligence', aliases: ['research', 'research hub', 'deep dive'], hint: 'Search sources and save cited investigations' },
  conferences: { id: 'conferences', label: 'Conference Portal', Icon: Mic, page: 'ConferencePortal', hint: 'Private audio calls and invitations' },
  news: { id: 'news', label: 'News & Updates', Icon: Newspaper, page: 'News', hint: 'Platform announcements, updates, and community news' },
  gallery: { id: 'gallery', label: 'Hero Gallery', Icon: Eye, page: 'CommandDeck', hint: 'View and explore the hero image gallery', action: 'openGallery' },
  insights: { id: 'insights', label: 'Insights & Analysis', Icon: BookOpen, page: 'Insights', hint: 'Deep-dive analyses, strategic frameworks, and thought leadership' },
  videos: { id: 'videos', label: 'SaintTube', Icon: Play, page: 'Videos', hint: 'Upload and watch videos (max 20 min)' },
  testimonials: { id: 'testimonials', label: 'Testimonials', Icon: Quote, page: 'Testimonials', hint: 'View and share community testimonials' },
  glossary: { id: 'glossary', label: 'Glossary', Icon: BookOpen, page: 'Glossary', hint: 'Reference guide to SaintAgent terms, Ultranet, and ecosystem concepts' },
  celestial: { id: 'celestial', label: 'Celestial Insights', Icon: Star, page: 'CelestialInsights', hint: 'Personalized oracle readings — horoscope, tarot, I Ching, runes & more' },
  initiations: { id: 'initiations', label: 'Initiations', Icon: Eye, page: 'Initiations', hint: 'Sacred pathways, 144K Activation & 7th Seal initiations' },
  quests: { id: 'quests', label: 'Quests', Icon: Trophy, page: 'Quests', hint: 'Quest system, badges, leaderboards & sacred connections' },
  missions: { id: 'missions', label: 'Missions', Icon: Zap, page: 'Missions', hint: 'Join collaborative missions and quests' },
  matches: { id: 'matches', label: 'Matches', Icon: CircleAlert, page: 'Matches', hint: 'AI-powered connections based on your profile' },
  gamification: { id: 'gamification', label: 'Gamification', Icon: Sparkles, page: 'Gamification', hint: 'Challenges, achievements, and leaderboards' },
  leaderboards: { id: 'leaderboards', label: 'Leaderboards', Icon: Medal, page: 'Leaderboards', hint: 'View rankings, top players, and your position' },
  lottery: { id: 'lottery', label: 'GGG Lottery', Icon: Ticket, page: 'Lottery', hint: 'Monthly lottery with GGG jackpot - $1.11 per ticket' },
  topgggmission: { id: 'topgggmission', label: 'Top GGG Mission', Icon: Globe, page: 'TopGGGMission', hint: 'The Ultranet Era - Sovereign Digital Infrastructure' },
  forum: { id: 'forum', label: 'Community Forum', Icon: MessageCircle, page: 'Forum', hint: 'Discuss, share, and connect with the community' },
  advice: { id: 'advice', label: 'Community Guidance', Icon: IterationCcw, page: 'Advice', hint: 'Seek guidance, share wisdom, AI-powered insights' },
  wisdom: { id: 'wisdom', label: 'Wisdom Exchange', Icon: BookOpen, page: 'WisdomExchange', hint: 'Browse, fact-check, and learn from Wisdom Cards' },
  mentorship: { id: 'mentorship', label: 'Mentorship', Icon: Users, page: 'Mentorship', hint: 'Find mentors or become one' },
  meetings: { id: 'meetings', label: 'Meetings', Icon: Calendar, page: 'Meetings', hint: 'Schedule and manage your meetings' },
  teams: { id: 'teams', label: 'Teams & Guilds', Icon: Shield, page: 'Teams', hint: 'Form teams for collaborative missions' },
  profiles: { id: 'profiles', label: 'Profiles', Icon: User, page: 'Profiles', hint: 'Discover members by rank and expertise' },
  crm: { id: 'crm', label: 'Contact Network', Icon: Users, page: 'CRM', hint: 'Federated CRM with trust-gated sharing' },
  activity: { id: 'activity', label: 'Activity Feed', Icon: TrendingUp, page: 'ActivityFeed', hint: 'See recent community activity' },
  messages: { id: 'messages', label: 'Messages', Icon: MessageCircle, page: 'Messages', hint: 'Direct and group conversations' },
  circles: { id: 'circles', label: 'Circles', Icon: Users, page: 'Circles', hint: 'Join interest and value-based communities' },
  events: { id: 'events', label: 'Events', Icon: CircleDot, page: 'Events', hint: 'Discover and create meetups' },
  communityfeed: { id: 'communityfeed', label: 'Community Feed', Icon: FileText, page: 'CommunityFeed', hint: 'Share and engage with community posts' },
  projects: { id: 'projects', label: 'Projects', Icon: Folder, page: 'Projects', hint: 'Manage and discover projects' },
  deals: { id: 'deals', label: 'Deal Tracking', Icon: Target, page: 'Deals', hint: 'Manage sales pipeline and deals' },
  reviewworkflow: { id: 'reviewworkflow', label: 'Review Queue', Icon: ClipboardCheck, page: 'ReviewerWorkflow', hint: 'Your assigned project reviews and guided review workflow' },
  reviewmanager: { id: 'reviewmanager', label: 'Review Manager', Icon: Shield, page: 'ReviewManagerDashboard', hint: 'Assign reviews, monitor progress, and audit reviewer performance', adminOnly: true },
  business5d: { id: 'business5d', label: '5D Business Entities', Icon: Building2, page: 'BusinessEntities', hint: 'Conscious businesses & transformational organizations' },
  betafeedback: { id: 'betafeedback', label: 'Beta Feedback', Icon: Smile, page: 'BetaFeedback', aliases: betaFeedbackAliases, hint: 'Submit feedback to help improve the platform' },
  marketplace: { id: 'marketplace', label: 'Marketplace', Icon: ShoppingBag, page: 'Marketplace', hint: 'Browse and list services' },
  broadcast: { id: 'broadcast', label: 'Broadcast', Icon: Mic, page: 'Broadcast', hint: 'Live podcasts, town halls & community broadcasts' },
  schedule: { id: 'schedule', label: 'Global Schedule', Icon: Globe, page: 'Schedule', hint: 'View all meetings, events & broadcasts in one place' },
  leader: { id: 'leader', label: 'Leader Channel', Icon: Radio, page: 'LeaderChannel', hint: 'Exclusive channel for verified leaders' },
  studio: { id: 'studio', label: 'Creator Studio', Icon: Paintbrush, page: 'Studio', hint: 'Manage your offerings, content, and subscriptions' },
  contentstudio: { id: 'contentstudio', label: 'Content Studio', Icon: Palette, page: 'ContentStudio', hint: 'Create, collaborate, and publish content with AI assistance' },
  affiliate: { id: 'affiliate', label: 'Affiliate Center', Icon: Share2, page: 'AffiliateCenter', hint: 'Share your referral link and track referrals' },
  collaborators: { id: 'collaborators', label: 'Collaborators', Icon: Users, page: 'FindCollaborators', hint: 'Find people to work with' },
  ggt: { id: 'ggt', label: 'Gaia Global Treasury', Icon: Shield, page: 'GaiaGlobalTreasury', hint: 'Transparent regulatory framework for verified collateral & global asset reconciliation' },
  g3dex: { id: 'g3dex', label: 'G3DEX Trading', Icon: Coins, page: 'G3Dex', hint: 'Swap, trade Neo-NFTs, escrow commodities & gold-backed assets' },
  gggcrypto: { id: 'gggcrypto', label: 'GGG Crypto', Icon: Coins, page: 'GGGCrypto', hint: 'Gaia Global Gold - Gold-backed cryptocurrency with staking and swap' },
  drx: { id: 'drx', label: 'Digital Rights Exchange', Icon: Key, page: 'DigitalRightsExchange', hint: 'Programmable digital asset rights - license, rent, and monetize your content' },
  authority144: { id: 'authority144', label: '144 Authority', Icon: Crown, page: 'Authority144', hint: 'Divine Currency Control & 144,000 Sacred Mission' },
  sovereignalliance: { id: 'sovereignalliance', label: 'Sovereign Alliance', Icon: Shield, page: 'SovereignAlliance', hint: 'A to Z Guide to Freedom - Education & Action for Sovereignty' },
  synchronicity: { id: 'synchronicity', label: 'Synchronicity Engine', Icon: Orbit, page: 'SynchronicityEngine', hint: 'Share and discover meaningful coincidences' },
  settings: { id: 'settings', label: 'Settings', Icon: Settings, page: 'Settings', aliases: ['profile settings', 'user settings'], hint: 'Account and app preferences' },
};

const NAV_GROUPS = [
  { key: 'discover', label: 'Discover', icon: Newspaper, items: ['news', 'gallery', 'insights', 'videos', 'testimonials', 'glossary', 'celestial'] },
  { key: 'participate', label: 'Participate', icon: Trophy, items: ['initiations', 'quests', 'missions', 'matches', 'gamification', 'leaderboards', 'lottery', 'topgggmission'] },
  { key: 'connect', label: 'Connect', icon: Users, items: ['forum', 'wisdom', 'advice', 'mentorship', 'meetings', 'conferences', 'teams', 'profiles', 'crm', 'activity', 'messages', 'circles', 'events', 'communityfeed'] },
  { key: 'build', label: 'Build & Manage', icon: Folder, items: ['observation', 'intelligence', 'watchlist', 'saveditems', 'documentvault', 'projects', 'deals', 'reviewworkflow', 'reviewmanager', 'business5d', 'betafeedback', 'marketplace', 'broadcast', 'schedule', 'leader', 'studio', 'contentstudio', 'affiliate', 'collaborators'] },
  { key: 'treasury', label: 'Treasury & Exchange', icon: Coins, isTreasury: true, items: ['ggt', 'g3dex', 'gggcrypto', 'drx', 'authority144', 'sovereignalliance'] },
  { key: 'intelligence', label: 'Intelligence', icon: Orbit, items: ['synchronicity', 'matches', 'celestial'] },
];

export { ALL_NAV_ITEMS, NAV_GROUPS };

// Build flat NAV_ITEMS from groups for backward compatibility (popup nav, etc.)
const SIMPLE_GROUPS = new Set(['participate', 'connect', 'build']);
const NAV_ITEMS = [
  ALL_NAV_ITEMS.command,
  ...NAV_GROUPS.flatMap(g => g.items.map(id => ALL_NAV_ITEMS[id]).filter(Boolean)),
  ALL_NAV_ITEMS.settings,
];

const STATUS_OPTIONS = [
  { value: 'online', label: 'Online', icon: Wifi, color: 'bg-emerald-500' },
  { value: 'focus', label: 'Focus', icon: Focus, color: 'bg-amber-500' },
  { value: 'dnd', label: 'Do Not Disturb', icon: Moon, color: 'bg-rose-500' },
];

const DM_POLICY_OPTIONS = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'followers', label: 'Followers' },
  { value: 'mutual', label: 'Mutual Only' },
  { value: 'none', label: 'Nobody' },
];

export default function Sidebar({ 
  isCollapsed,
  width,
  onResize,
  onResizeDraggingChange,
  onToggle,
  currentPage,
  startNavCollapsed = false,
  profile,
  onStatusChange,
  notifications = [],
  onDMPolicyChange,
  theme,
  onThemeToggle
}) {
  const { t } = useLanguage();
  const [sidebarMode, setSidebarMode] = useState(() => { try { return localStorage.getItem('sa-sidebar-mode') || 'advanced'; } catch { return 'advanced'; } });
  const changeMemberMode = value => { setSidebarMode(value); try { localStorage.setItem('sa-sidebar-mode', value); } catch { /* still apply while open */ } };
  const [status, setStatus] = useState(profile?.status || 'online');
  const [dmPolicy, setDMPolicy] = useState(profile?.dm_policy || 'everyone');

  const [navPopupOpen, setNavPopupOpen] = useState(false);
  const [presencePopupOpen, setPresencePopupOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState(null);
  const { mode, navOpen, setNavOpen, expandedGroups, toggleGroup, changeNavMode } =
    useSidebarNavigation({ groups: NAV_GROUPS, currentPage, startNavCollapsed, onToggle });
  React.useEffect(() => setOpenGroup(null), [isCollapsed, navOpen, currentPage]);
  const sectionSize = useSidebarSectionSizes(isCollapsed);
  const [sectionOverrides, setSectionOverrides] = useState({});
  const sectionsCollapsed = mode === 'collapsed';
  const presenceOpen = sectionOverrides.presence ?? !sectionsCollapsed;
  const appearanceOpen = sectionOverrides.appearance ?? !sectionsCollapsed;
  const leaderboardOpen = sectionOverrides.leaders ?? !sectionsCollapsed;
  const toggleSection = section => setSectionOverrides(previous => ({
    ...previous, [section]: !(previous[section] ?? !sectionsCollapsed),
  }));
  const changeSidebarMode = (value, compact = false) => {
    setSectionOverrides({});
    changeNavMode(value, compact);
  };
  const [presenceHidden, setPresenceHidden] = useState(() => {
    try { return localStorage.getItem('presenceHidden') === 'true'; } catch { return false; }
  });
  const [themeOpen, setThemeOpen] = useState(false);
  const [bgEffectOpen, setBgEffectOpen] = useState(true);
  const [appearanceHidden, setAppearanceHidden] = useState(() => {
    try { return localStorage.getItem('appearanceHidden') === 'true'; } catch { return false; }
  });
  const [navPopupCollapsed, setNavPopupCollapsed] = useState(false);
  const [bgEffect, setBgEffect] = useState(() => {
    try { return localStorage.getItem('bgEffect') || 'matrix'; } catch { return 'matrix'; }
  });
  const [matrixSpeed, setMatrixSpeed] = useState(() => {
    try { return parseFloat(localStorage.getItem('matrixSpeed')) || 1; } catch { return 1; }
  });
  const [matrixBrightness, setMatrixBrightness] = useState(() => {
    try { return parseFloat(localStorage.getItem('matrixBrightness')) || 0.8; } catch { return 0.8; }
  });
  const [matrixVariance, setMatrixVariance] = useState(() => {
    try { return parseFloat(localStorage.getItem('matrixVariance')) || 0.5; } catch { return 0.5; }
  });
  const [viewMode, setViewMode] = useState(getStoredViewMode);
  const isDark = theme === 'dark';

  // Listen for view mode changes from Command Deck
  React.useEffect(() => {
    const handleViewModeChange = (e) => {
      if (e.detail?.viewMode) {
        setViewMode(e.detail.viewMode);
      }
    };
    // Also check localStorage on storage events
    const handleStorage = () => {
      setViewMode(getStoredViewMode());
    };
    document.addEventListener('viewModeChange', handleViewModeChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      document.removeEventListener('viewModeChange', handleViewModeChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Persist background effect and dispatch event for Layout
  React.useEffect(() => {
    try { localStorage.setItem('bgEffect', bgEffect); } catch {}
    document.dispatchEvent(new CustomEvent('bgEffectChange', { detail: { effect: bgEffect } }));
  }, [bgEffect]);

  // Persist and dispatch matrix settings
  React.useEffect(() => {
    try { localStorage.setItem('matrixSpeed', String(matrixSpeed)); } catch {}
    document.dispatchEvent(new CustomEvent('matrixSettingsChange', { detail: { speed: matrixSpeed, brightness: matrixBrightness } }));
  }, [matrixSpeed, matrixBrightness]);

  React.useEffect(() => {
    try { localStorage.setItem('matrixBrightness', String(matrixBrightness)); } catch {}
    document.dispatchEvent(new CustomEvent('matrixSettingsChange', { detail: { speed: matrixSpeed, brightness: matrixBrightness, variance: matrixVariance } }));
  }, [matrixBrightness]);

  React.useEffect(() => {
    try { localStorage.setItem('matrixVariance', String(matrixVariance)); } catch {}
    document.dispatchEvent(new CustomEvent('matrixSettingsChange', { detail: { speed: matrixSpeed, brightness: matrixBrightness, variance: matrixVariance } }));
  }, [matrixVariance]);

  // Pop-off state
  const [isPoppedOff, setIsPoppedOff] = useState(false);
  const [popIconsOnly, setPopIconsOnly] = useState(false);
  const [popPosition, setPopPosition] = useState({ x: 50, y: 50 });
  const [popSize, setPopSize] = useState({ width: 280, height: 600 });
  const displayedPopWidth = popIconsOnly ? 64 : popSize.width;
  const displayedPopX = Math.max(0, Math.min(popPosition.x, window.innerWidth - displayedPopWidth));
  const popDragRef = React.useRef({ startX: 0, startY: 0, startPosX: 0, startPosY: 0 });
  const resizeRef = React.useRef({ startX: 0, startY: 0, startW: 0, startH: 0, edge: '' });

  // Load pop-off state from localStorage
  React.useEffect(() => {
    try {
      const savedPop = localStorage.getItem('sidebarPoppedOff');
      if (savedPop === 'true') setIsPoppedOff(true);
      const savedPos = localStorage.getItem('sidebarPopPosition');
      if (savedPos) setPopPosition(JSON.parse(savedPos));
      const savedSize = localStorage.getItem('sidebarPopSize');
      if (savedSize) setPopSize(JSON.parse(savedSize));
    } catch {}
  }, []);

  // Save pop-off state
  React.useEffect(() => {
    try {
      localStorage.setItem('sidebarPoppedOff', String(isPoppedOff));
      localStorage.setItem('sidebarPopPosition', JSON.stringify(popPosition));
      localStorage.setItem('sidebarPopSize', JSON.stringify(popSize));
    } catch {}
  }, [isPoppedOff, popPosition, popSize]);

  // Pop-off drag handlers
  const onPopDragMove = (e) => {
    const dx = e.clientX - popDragRef.current.startX;
    const dy = e.clientY - popDragRef.current.startY;
    setPopPosition({
      x: Math.max(0, Math.min(window.innerWidth - displayedPopWidth, popDragRef.current.startPosX + dx)),
      y: Math.max(0, Math.min(window.innerHeight - 50, popDragRef.current.startPosY + dy))
    });
  };
  const onPopDragEnd = () => {
    document.removeEventListener('mousemove', onPopDragMove);
    document.removeEventListener('mouseup', onPopDragEnd);
  };
  const onPopDragStart = (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    popDragRef.current = { startX: e.clientX, startY: e.clientY, startPosX: displayedPopX, startPosY: popPosition.y };
    document.addEventListener('mousemove', onPopDragMove);
    document.addEventListener('mouseup', onPopDragEnd);
  };

  // Resize handlers
  const onResizeMove = (e) => {
    const dx = e.clientX - resizeRef.current.startX;
    const dy = e.clientY - resizeRef.current.startY;
    const edge = resizeRef.current.edge;
    let newW = resizeRef.current.startW;
    let newH = resizeRef.current.startH;
    let newX = popPosition.x;
    let newY = popPosition.y;

    if (edge.includes('e')) newW = Math.max(220, resizeRef.current.startW + dx);
    if (edge.includes('w')) {
      newW = Math.max(220, resizeRef.current.startW - dx);
      newX = resizeRef.current.startPosX + dx;
    }
    if (edge.includes('s')) newH = Math.max(300, resizeRef.current.startH + dy);
    if (edge.includes('n')) {
      newH = Math.max(300, resizeRef.current.startH - dy);
      newY = resizeRef.current.startPosY + dy;
    }

    setPopSize({ width: newW, height: newH });
    if (edge.includes('w') || edge.includes('n')) {
      setPopPosition({ x: newX, y: newY });
    }
  };
  const onResizeEnd = () => {
    document.removeEventListener('mousemove', onResizeMove);
    document.removeEventListener('mouseup', onResizeEnd);
  };
  const onResizeStart = (e, edge) => {
    e.preventDefault();
    e.stopPropagation();
    resizeRef.current = { 
      startX: e.clientX, 
      startY: e.clientY, 
      startW: popSize.width, 
      startH: popSize.height,
      startPosX: displayedPopX,
      startPosY: popPosition.y,
      edge 
    };
    document.addEventListener('mousemove', onResizeMove);
    document.addEventListener('mouseup', onResizeEnd);
  };

  React.useEffect(() => {
    return () => {
      document.removeEventListener('mousemove', onPopDragMove);
      document.removeEventListener('mouseup', onPopDragEnd);
      document.removeEventListener('mousemove', onResizeMove);
      document.removeEventListener('mouseup', onResizeEnd);
    };
  }, []);

  // Ensure we have an email even if profile hasn't loaded yet
  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });
  const messagesEmail = profile?.user_id || currentUser?.email;

  const { data: unreadMessages = [] } = useQuery({
    queryKey: ['unreadMessages', messagesEmail],
    queryFn: () => base44.entities.Message.filter({ to_user_id: messagesEmail, is_read: false }, '-created_date', 1000),
    enabled: !!messagesEmail,
    refetchInterval: 5000
  });



  const handleStatusChange = (value) => {
    setStatus(value);
    onStatusChange?.(value);
  };

  const handleDMChange = (value) => {
    setDMPolicy(value);
    onDMPolicyChange?.(value);
  };

  const statusOption = STATUS_OPTIONS.find(s => s.value === status);

  // Render full sidebar content (reused in both docked and popped-off modes)
  const renderSidebarContent = (inPopup = false) => (
    <div className="h-full flex flex-col">
      {/* Navigation */}
      <SidebarSectionSizer label="Navigation" open={navOpen} fill {...sectionSize('navigation', inPopup)}>
        {/* Nav Header with Popout */}
        {(!isCollapsed || inPopup) && (
          <div className="shrink-0 px-2 pt-1.5 pb-0.5">
            <button
              onClick={() => {
                setNavPopupOpen(true);
                // Collapse the sidebar when Quick Nav is opened
                if (!isCollapsed && onToggle) onToggle();
              }}
              className="w-full flex items-center justify-between px-1.5 py-1 rounded-lg hover:bg-slate-50 transition-colors"
              title="Pop out navigation"
            >
              <span className="text-xs font-semibold text-slate-900 uppercase tracking-wide">Quick Nav</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        )}
        <div className={cn("shrink-0 px-3 py-2 flex items-center justify-between", isCollapsed && !inPopup && "justify-center px-1")}> 
          {(!isCollapsed || inPopup) && (
            <span className="text-xs font-semibold text-slate-900 uppercase tracking-wide">Navigation</span>
          )}
          <button
            data-sidebar-nav-toggle
            onClick={() => setNavOpen(!navOpen)}
            className={cn("p-1 rounded-md hover:bg-slate-50", isCollapsed && !inPopup && "w-full flex items-center justify-center")}
            aria-expanded={navOpen}
            aria-label={navOpen ? 'Collapse navigation' : 'Expand navigation'}
            title={navOpen ? 'Collapse' : 'Expand'}
          >
            {navOpen ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
          <nav className={cn("p-3 pt-0 space-y-0.5", navOpen ? "min-h-0 flex-1 overflow-y-auto" : "shrink-0", isCollapsed && !inPopup && "p-1 pt-0 space-y-0.5")}>
            <SidebarPageSearch
              limitResultsHeight={!navOpen}
              pages={Object.values(ALL_NAV_ITEMS).filter(item => !item.action && !item.locked &&
                (!item.adminOnly || currentUser?.role === 'admin') &&
                (item.id !== 'leader' || profile?.leader_tier === 'verified144k'))}
              collapsed={isCollapsed && !inPopup}
              onExpand={onToggle}
            >
            {navOpen && <TooltipProvider delayDuration={200}>
              {/* Command Deck — always at top */}
              {(() => {
                const item = ALL_NAV_ITEMS.command;
                const isActive = currentPage === item.id;
                const showExpanded = !isCollapsed || inPopup;
                const link = (
                  <Link
                    to={createPageUrl(item.page)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all relative group",
                      isActive ? "bg-violet-100 text-violet-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                      isCollapsed && !inPopup && "px-1.5 py-1.5 justify-center"
                    )}
                  >
                    <LayoutDashboard className={cn("w-5 h-5 shrink-0", isActive ? "text-violet-600" : "text-slate-400 group-hover:text-slate-600")} />
                    {showExpanded && <span className="font-medium text-sm text-slate-900">{t(item.label)}</span>}
                  </Link>
                );
                return (
                  <Tooltip>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right" className="max-w-xs backdrop-blur-md bg-white/80 border border-white/50 shadow-lg">
                      <p className="text-sm font-medium text-slate-900">{t(item.label)}</p>
                      <p className="text-xs text-slate-600">{item.hint}</p>
                    </TooltipContent>
                  </Tooltip>
                );
              })()}

              {/* Grouped Navigation */}
              {NAV_GROUPS.filter(group => sidebarMode !== 'simple' || SIMPLE_GROUPS.has(group.key) || group.items.includes(currentPage)).map(group => {
                const groupItems = group.items
                  .map(id => ALL_NAV_ITEMS[id])
                  .filter(item => {
                    if (!item) return false;
                    if (item.adminOnly && currentUser?.role !== 'admin') return false;
                    return true;
                  });
                if (groupItems.length === 0) return null;

                const isGroupExpanded = !!expandedGroups[group.key];
                const hasActivePage = groupItems.some(item => currentPage === item.id);
                const showExpanded = !isCollapsed || inPopup;
                const GroupIcon = group.icon;

                const renderGroupItems = (closeFlyout) => (
                      <div className={cn(
                        "space-y-0.5 pl-1 mt-0.5",
                        group.isTreasury && "bg-amber-50/40 rounded-lg py-1 -mx-0.5 px-1.5"
                      )}>
                        <BookmarkNavTab onNavigate={closeFlyout} />
                        {groupItems.map(item => {
                          const isActive = currentPage === item.id;
                          const badgeValue = item.id === 'messages' ? (unreadMessages?.length || 0) : 0;
                          const isLeaderLocked = item.id === 'leader' && profile?.leader_tier !== 'verified144k';
                          const isLocked = item.locked || isLeaderLocked;
                          const ItemIcon = item.Icon;

                          const navLink = (
                            <Link
                              key={item.id}
                              to={isLocked ? '#' : createPageUrl(item.page)}
                              onClick={(e) => {
                                if (isLocked) { e.preventDefault(); return; }
                                closeFlyout?.();
                                if (item.action === 'openGallery') {
                                  e.preventDefault();
                                  document.dispatchEvent(new CustomEvent('openHeroGallery', { detail: { startIndex: 0 } }));
                                }
                              }}
                              className={cn(
                                "flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-all relative group",
                                isActive
                                  ? group.isTreasury ? "bg-amber-100 text-amber-800" : "bg-violet-100 text-violet-700"
                                  : "text-slate-600 hover:bg-slate-50/80 hover:text-slate-900",
                                isLocked && "opacity-60 cursor-not-allowed"
                              )}
                            >
                              {ItemIcon && <ItemIcon className={cn(
                                "w-4 h-4 shrink-0",
                                isActive
                                  ? group.isTreasury ? "text-amber-600" : "text-violet-600"
                                  : "text-slate-400 group-hover:text-slate-500"
                              )} />}
                              <span className="font-medium text-[13px] text-slate-800 truncate">{t(item.label)}</span>
                              {badgeValue > 0 && !isLocked && (
                                <Badge className="ml-auto bg-violet-600 text-white text-[10px] px-1.5 py-0">{badgeValue}</Badge>
                              )}
                              {isLocked && (
                                <Lock className="w-3 h-3 ml-auto text-slate-400" />
                              )}
                            </Link>
                          );

                          if (closeFlyout) return navLink;
                          return (
                            <Tooltip key={item.id}>
                              <TooltipTrigger asChild>{navLink}</TooltipTrigger>
                              <TooltipContent side="right" className="max-w-xs backdrop-blur-md bg-white/80 border border-white/50 shadow-lg">
                                <p className="text-sm font-medium text-slate-900">{t(item.label)}</p>
                                {item.hint && <p className="text-xs text-slate-600">{item.hint}</p>}
                              </TooltipContent>
                            </Tooltip>
                          );
                        })}
                        </div>
                        );
                        if (!showExpanded) return <SidebarGroupFlyout key={group.key} group={{ ...group, label: t(group.label) }} openGroup={openGroup} setOpenGroup={setOpenGroup} active={hasActivePage}>
                        {renderGroupItems}
                        </SidebarGroupFlyout>;

                        return (
                        <div key={group.key} className={cn("mt-1", group.isTreasury && "mt-2")}>
                        {group.isTreasury && <div className="mx-2 mb-1.5 border-t border-amber-200" />}
                        <button
                        data-tour-nav-group={group.key}
                        aria-expanded={isGroupExpanded}
                        onClick={() => toggleGroup(group.key)}
                        className={cn(
                        "w-full flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors text-left",
                        group.isTreasury ? "hover:bg-amber-50" : "hover:bg-slate-50",
                        hasActivePage && !isGroupExpanded && (group.isTreasury ? "bg-amber-50" : "bg-violet-50/50")
                        )}
                        >
                        <GroupIcon className={cn(
                        "w-3.5 h-3.5 shrink-0",
                        group.isTreasury ? "text-amber-600" : hasActivePage ? "text-violet-500" : "text-slate-400"
                        )} />
                        <span className={cn(
                        "text-[10px] font-semibold uppercase tracking-wider flex-1",
                        group.isTreasury ? "text-amber-700" : "text-slate-500"
                        )}>
                        {group.label}
                        </span>
                        {isGroupExpanded
                        ? <ChevronUp className="w-3 h-3 text-slate-400" />
                        : <ChevronDown className="w-3 h-3 text-slate-400" />}
                        </button>
                        {isGroupExpanded && renderGroupItems()}
                        </div>
                        );
                        })}

                        {/* Settings — always at bottom */}
              {(() => {
                const item = ALL_NAV_ITEMS.settings;
                const isActive = currentPage === item.id;
                const showExpanded = !isCollapsed || inPopup;
                const link = (
                  <Link
                    to={createPageUrl(item.page)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all relative group mt-2",
                      isActive ? "bg-violet-100 text-violet-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                      isCollapsed && !inPopup && "px-1.5 py-1.5 justify-center mt-1"
                    )}
                  >
                    <Settings className={cn("w-5 h-5 shrink-0", isActive ? "text-violet-600" : "text-slate-400 group-hover:text-slate-600")} />
                    {showExpanded && <span className="font-medium text-sm text-slate-900">{t(item.label)}</span>}
                  </Link>
                );
                return (
                  <Tooltip>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right" className="max-w-xs backdrop-blur-md bg-white/80 border border-white/50 shadow-lg">
                      <p className="text-sm font-medium text-slate-900">{t(item.label)}</p>
                      <p className="text-xs text-slate-600">{item.hint}</p>
                    </TooltipContent>
                  </Tooltip>
                );
              })()}
            </TooltipProvider>}
            </SidebarPageSearch>
          </nav>
      </SidebarSectionSizer>

      {/* Show presence toggle when hidden */}
      {presenceHidden && !isCollapsed && !inPopup && (
        <div className="border-t border-slate-100 px-3 py-2">
          <button
            onClick={() => {
              setPresenceHidden(false);
              try { localStorage.setItem('presenceHidden', 'false'); } catch {}
            }}
            className="w-full flex items-center justify-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 transition-colors text-slate-500 hover:text-slate-700"
            title="Show presence section"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">Show Presence</span>
          </button>
        </div>
      )}

      {/* Show appearance toggle when hidden */}
      {appearanceHidden && !isCollapsed && !inPopup && (
        <div className="border-t border-slate-100 px-3 py-2">
          <button
            onClick={() => {
              setAppearanceHidden(false);
              try { localStorage.setItem('appearanceHidden', 'false'); } catch {}
            }}
            className="w-full flex items-center justify-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 transition-colors text-slate-500 hover:text-slate-700"
            title="Show appearance section"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span className="text-xs font-medium">Show Appearance</span>
          </button>
        </div>
      )}

      {/* Leaderboard - always rendered so "Show Leaders" button appears */}
      <SidebarLeaderboard
        isCollapsed={isCollapsed}
        inPopup={inPopup}
        leaderboardOpen={leaderboardOpen}
        onToggleLeaderboard={() => toggleSection('leaders')}
        showCollapsedPreview={!sectionsCollapsed}
        sectionSize={sectionSize('leaders', inPopup)}
        profile={profile}
        currentUserEmail={currentUser?.email}
      />

      {/* Appearance Section - Dedicated section for theme & effects */}
      <SidebarSectionSizer label="Appearance" open={appearanceOpen && (!isCollapsed || inPopup) && (!appearanceHidden || inPopup)} {...sectionSize('appearance', inPopup)}>
      <div className={cn(
        "border-t border-slate-100",
        (isCollapsed && !inPopup) ? "px-2 py-1" : "px-2 py-1",
        !appearanceOpen && !isCollapsed && "pb-0",
        appearanceOpen && "pb-2",
        appearanceHidden && !inPopup && "hidden"
      )}>
        {/* Collapsed: Show theme icon button */}
        {(isCollapsed && !inPopup) ? (
          <TooltipProvider delayDuration={100}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => {
                    const order = ['light', 'dark', 'hacker'];
                    const idx = order.indexOf(theme);
                    onThemeToggle(order[(idx + 1) % order.length]);
                  }}
                  className={cn(
                    "w-full flex items-center justify-center p-2 rounded-lg transition-colors",
                    "hover:bg-slate-50 text-slate-500"
                  )}
                >
                  {theme === 'light' ? <Sun className="w-5 h-5 text-amber-500" /> : 
                   theme === 'dark' ? <Moon className="w-5 h-5 text-indigo-400" /> : 
                   <Terminal className="w-5 h-5 text-green-500" />}
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p className="text-sm font-medium">Click to switch theme</p>
                <p className="text-xs text-slate-500">Current: {theme}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          /* Expanded: Full appearance controls */
          <div className="space-y-2">
            {/* Section Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 px-1">
                <div className="p-1 rounded-lg bg-violet-100">
                  <Sun className="w-3 h-3 text-violet-600" />
                </div>
                <span className="text-[10px] font-semibold text-slate-900 uppercase tracking-wide">Appearance</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => toggleSection('appearance')}
                  className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                  aria-expanded={appearanceOpen}
                  aria-label={appearanceOpen ? 'Collapse appearance' : 'Expand appearance'}
                  title={appearanceOpen ? 'Collapse' : 'Expand'}
                >
                  {appearanceOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500" />
                  )}
                </button>
                <button
                  onClick={() => {
                    setAppearanceHidden(true);
                    try { localStorage.setItem('appearanceHidden', 'true'); } catch {}
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Hide appearance section"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </div>

            {appearanceOpen && (
              <>
                {/* Quick Theme Switcher - Always visible */}
                <div className="flex items-center gap-1.5 p-1.5 bg-slate-50 rounded-lg">
                  <button
                    onClick={() => onThemeToggle('light')}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-[10px] font-medium transition-all",
                      theme === 'light' 
                        ? "bg-white shadow-sm text-amber-600 ring-1 ring-amber-200" 
                        : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
                    )}
                  >
                    <Sun className={cn("w-3 h-3", theme === 'light' && "text-amber-500")} />
                    Light
                  </button>
                  <button
                    onClick={() => onThemeToggle('dark')}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-[10px] font-medium transition-all",
                      theme === 'dark' 
                        ? "bg-slate-800 shadow-sm text-blue-400 ring-1 ring-blue-500/30" 
                        : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
                    )}
                  >
                    <Moon className={cn("w-3 h-3", theme === 'dark' && "text-indigo-400")} />
                    Dark
                  </button>
                  <button
                    onClick={() => onThemeToggle('hacker')}
                    className={cn(
                      "flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-[10px] font-medium transition-all",
                      theme === 'hacker' 
                        ? "bg-black shadow-sm text-green-400 ring-1 ring-green-500/30" 
                        : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
                    )}
                  >
                    <Terminal className="w-3 h-3" />
                    Hacker
                  </button>
                </div>

                {/* Background Effects - only for dark and hacker themes */}
              {theme !== 'light' && (
              <Collapsible open={bgEffectOpen} onOpenChange={setBgEffectOpen}>
                <CollapsibleTrigger className="w-full flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-slate-50 bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                    <span className="text-xs font-medium text-slate-700">Background Effect</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 capitalize">{bgEffect === 'off' ? 'None' : bgEffect}</span>
                    {bgEffectOpen ? <ChevronUp className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent className="pt-2 space-y-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { value: 'matrix', icon: Zap, label: 'Matrix', color: 'text-green-500' },
                      { value: 'starfield', icon: Star, label: 'Stars', color: 'text-teal-400' },
                      { value: 'nebula', icon: Cloud, label: 'Nebula', color: 'text-purple-500' },
                      { value: 'circuit', icon: Waves, label: 'Circuit', color: 'text-cyan-500' },
                      { value: 'fractal', icon: Sparkles, label: 'Fractal', color: 'text-pink-500' },
                      { value: 'off', icon: Ban, label: 'Off', color: 'text-slate-400' },
                    ].map((effect) => (
                      <button
                        key={effect.value}
                        onClick={() => setBgEffect(effect.value)}
                        className={cn(
                          "flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs transition-all",
                          bgEffect === effect.value
                            ? "bg-violet-100 text-violet-700 ring-1 ring-violet-200"
                            : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                        )}
                      >
                        <effect.icon className={cn("w-3 h-3", bgEffect === effect.value ? "text-violet-600" : effect.color)} />
                        {effect.label}
                      </button>
                    ))}
                  </div>

                  {/* Speed & Brightness sliders for animated effects */}
                  {bgEffect !== 'off' && (
                    <div className="mt-2 space-y-2.5 pt-2 border-t border-slate-100">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between px-1">
                          <Label className="text-[10px] text-slate-500">Speed</Label>
                          <span className="text-[10px] text-slate-400">{matrixSpeed.toFixed(1)}x</span>
                        </div>
                        <Slider
                          value={[matrixSpeed]}
                          onValueChange={([v]) => setMatrixSpeed(v)}
                          min={0.2}
                          max={3}
                          step={0.1}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between px-1">
                          <Label className="text-[10px] text-slate-500">Brightness</Label>
                          <span className="text-[10px] text-slate-400">{Math.round(matrixBrightness * 100)}%</span>
                        </div>
                        <Slider
                          value={[matrixBrightness]}
                          onValueChange={([v]) => setMatrixBrightness(v)}
                          min={0.1}
                          max={1}
                          step={0.05}
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between px-1">
                          <Label className="text-[10px] text-slate-500">Variance</Label>
                          <span className="text-[10px] text-slate-400">{Math.round(matrixVariance * 100)}%</span>
                        </div>
                        <Slider
                          value={[matrixVariance]}
                          onValueChange={([v]) => setMatrixVariance(v)}
                          min={0}
                          max={1}
                          step={0.05}
                          className="w-full"
                        />
                      </div>
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
              )}
              </>
            )}
          </div>
        )}
      </div>
      </SidebarSectionSizer>

      {/* Footer - Status Controls - hidden when collapsed or presence hidden */}
      <SidebarSectionSizer label="Presence" open={presenceOpen && (!isCollapsed || inPopup) && (!presenceHidden || inPopup)} {...sectionSize('presence', inPopup)}>
      <div className={cn(
        "border-t border-slate-100 p-2 space-y-1.5",
        !presenceOpen && "pb-1",
        (isCollapsed && !inPopup) && "hidden",
        presenceHidden && !inPopup && "hidden"
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {(!isCollapsed || inPopup) && (
              <span className="text-xs font-semibold text-slate-900 uppercase tracking-wide">Presence</span>
            )}
          </div>
          {(!isCollapsed || inPopup) && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPresencePopupOpen(true)}
                className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                title="Pop out presence section"
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                onClick={() => toggleSection('presence')}
                className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                aria-expanded={presenceOpen}
                aria-label={presenceOpen ? 'Collapse presence' : 'Expand presence'}
                title={presenceOpen ? 'Collapse' : 'Expand'}
              >
                {presenceOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>
              <button
                onClick={() => {
                  const newVal = !presenceHidden;
                  setPresenceHidden(newVal);
                  try { localStorage.setItem('presenceHidden', String(newVal)); } catch {}
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                title={presenceHidden ? 'Show presence section' : 'Hide presence section'}
              >
                {presenceHidden ? (
                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
            </div>
          )}
        </div>

        {/* RP & Rank Header */}
        {(presenceOpen || !sectionsCollapsed) && (!isCollapsed || inPopup) && profile && (
          <div className="flex items-center justify-between px-1 py-1 bg-violet-50 rounded-lg">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-3.5 h-3.5 text-violet-500" />
              <span className="text-xs font-semibold text-violet-700">{profile.rank_points || profile.rp_points || 0} RP</span>
            </div>
            <span className="text-xs font-medium capitalize text-violet-600 bg-violet-100 px-2 py-0.5 rounded-full">{(profile.rank_code && RP_LADDER.find(r => r.code === profile.rank_code)?.title) || (profile.rp_rank_code && RP_LADDER.find(r => r.code === profile.rp_rank_code)?.title) || getRPRank(profile.rank_points || profile.rp_points || 0).title}</span>
          </div>
        )}



        {presenceOpen && (
          <>
            <div className={cn(
              "flex items-center gap-3",
              (isCollapsed && !inPopup) && "justify-center"
            )}>
              <div className={cn(
                "w-3 h-3 rounded-full animate-pulse",
                statusOption?.color
              )} />
              {(!isCollapsed || inPopup) && (
                <Select value={status} onValueChange={handleStatusChange}>
                  <SelectTrigger className="h-9 text-sm text-slate-900 dark:text-white dark:border-[rgba(0,255,136,0.3)]">
                    <SelectValue placeholder="Online" />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-[#0a0a0a] dark:border-[rgba(0,255,136,0.3)]">
                    {STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="text-slate-900 dark:text-white dark:hover:bg-[rgba(0,255,136,0.1)]">
                        <div className="flex items-center gap-2">
                          <div className={cn("w-2 h-2 rounded-full", opt.color)} />
                          {opt.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {(!isCollapsed || inPopup) && (
              <div className="flex items-center gap-3">
                <MessageCircle className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <Select value={dmPolicy} onValueChange={handleDMChange}>
                  <SelectTrigger className="h-9 text-sm text-slate-900 dark:text-white dark:border-[rgba(0,255,136,0.3)]">
                    <SelectValue placeholder="DMs: Everyone" />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-[#0a0a0a] dark:border-[rgba(0,255,136,0.3)]">
                    {DM_POLICY_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value} className="text-slate-900 dark:text-white dark:hover:bg-[rgba(0,255,136,0.1)]">
                        DMs: {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </>
        )}

        <Link
          to={createPageUrl('Profile')}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all mt-2 bg-violet-50 hover:bg-violet-100 text-violet-700 md:hidden",
            (isCollapsed && !inPopup) && "justify-center px-2",
            sectionsCollapsed && !presenceOpen && "hidden"
          )}
        >
          {profile?.avatar_url ? (
            <Avatar className="w-6 h-6">
              <AvatarImage src={profile.avatar_url} />
              <AvatarFallback className="text-xs">{profile?.display_name?.charAt(0)}</AvatarFallback>
            </Avatar>
          ) : (
            <User className="w-5 h-5" />
          )}
          {(!isCollapsed || inPopup) && (
            <span className="font-medium text-sm">My Profile</span>
          )}
        </Link>

        {(isCollapsed && !inPopup) && (
          <Button 
            variant="ghost" 
            size="icon"
            className="w-full"
            onClick={onToggle}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        )}
      </div>
      </SidebarSectionSizer>
    </div>
  );

  // Popped-off panel render
  if (isPoppedOff) {
    return (
      <div
        className="fixed bg-white rounded-xl shadow-2xl border border-slate-200 flex flex-col z-[60] overflow-hidden"
        style={{
          left: displayedPopX,
          top: popPosition.y,
          width: displayedPopWidth,
          height: popSize.height,
        }}
      >
        {/* Header */}
        <div
          onMouseDown={onPopDragStart}
          className={cn('bg-gradient-to-r from-violet-600 to-violet-700 flex items-center cursor-move shrink-0', popIconsOnly ? 'flex-col gap-1 py-2' : 'min-h-10 justify-between px-3')}
        >
          <div className="flex items-center gap-2 text-white">
            <Move aria-hidden="true" className="w-4 h-4 opacity-70" />
            {!popIconsOnly && <span className="text-sm font-medium">Navigation</span>}
          </div>
          <div className={cn('flex items-center gap-1', popIconsOnly && 'flex-col')}>
            <button type="button" onClick={() => setPopIconsOnly(value => !value)}
              className="flex size-7 items-center justify-center rounded-lg hover:bg-white/20 transition-colors"
              title={popIconsOnly ? 'Expand navigation' : 'Switch to icons only'}
              aria-label={popIconsOnly ? 'Expand navigation' : 'Switch to icons only'}>
              {popIconsOnly ? <ChevronRight aria-hidden="true" className="size-4 text-white" /> : <ChevronLeft aria-hidden="true" className="size-4 text-white" />}
            </button>
            <button type="button"
              onClick={() => { setPopIconsOnly(false); setIsPoppedOff(false); }}
              className="flex size-7 items-center justify-center rounded-lg hover:bg-white/20 transition-colors"
              aria-label="Dock panel" title="Dock panel"
            >
              <PanelLeft aria-hidden="true" className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        {/* Content */}
        {!popIconsOnly && <ActivityTicker placement="sidebar" />}
        <div className="shrink-0 border-b px-2"><BookmarkNavTab compact={popIconsOnly} popover /></div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {popIconsOnly ? <DetachedSidebarIcons items={sidebarMode === 'simple' ? NAV_ITEMS.filter(item => item.id === currentPage || ['command', 'settings'].includes(item.id) || NAV_GROUPS.some(group => SIMPLE_GROUPS.has(group.key) && group.items.includes(item.id))) : NAV_ITEMS} role={currentUser?.role} leaderTier={profile?.leader_tier}
            currentPage={currentPage} unreadCount={unreadMessages?.length || 0} /> : renderSidebarContent(true)}
        </div>
        <div className={cn('shrink-0 pb-2', !popIconsOnly && 'px-2')}>
          <SidebarQuickAccess catalog={ALL_NAV_ITEMS} {...{ profile, theme, notifications }} onStatusChange={async value => { await onStatusChange?.(value); setStatus(value); }} onThemeToggle={onThemeToggle} unreadCount={unreadMessages.length} leaderTier={profile?.leader_tier} compact={popIconsOnly} sizing={sectionSize(popIconsOnly ? 'quickAccessCompact' : 'quickAccess', true)} maxSize={Math.floor(popSize.height * 0.4)} />
          <SidebarMemberInfo compact={popIconsOnly} user={currentUser} {...{ profile, notifications }} mode={sidebarMode} onModeChange={changeMemberMode} />
          {!popIconsOnly && <SidebarNavFooter onChange={changeSidebarMode} />}
        </div>

        {/* Resize handles */}
        {!popIconsOnly && <>
        <div onMouseDown={(e) => onResizeStart(e, 'e')} className="absolute right-0 top-10 bottom-0 w-2 cursor-e-resize hover:bg-violet-200/50" />
        <div onMouseDown={(e) => onResizeStart(e, 's')} className="absolute bottom-0 left-0 right-0 h-2 cursor-s-resize hover:bg-violet-200/50" />
        <div onMouseDown={(e) => onResizeStart(e, 'se')} className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize hover:bg-violet-200/50" />
        <div onMouseDown={(e) => onResizeStart(e, 'w')} className="absolute left-0 top-10 bottom-0 w-2 cursor-w-resize hover:bg-violet-200/50" />
        <div onMouseDown={(e) => onResizeStart(e, 'n')} className="absolute top-0 left-0 right-0 h-2 cursor-n-resize hover:bg-violet-200/50" />
        <div onMouseDown={(e) => onResizeStart(e, 'nw')} className="absolute top-0 left-0 w-4 h-4 cursor-nw-resize hover:bg-violet-200/50" />
        <div onMouseDown={(e) => onResizeStart(e, 'ne')} className="absolute top-0 right-0 w-4 h-4 cursor-ne-resize hover:bg-violet-200/50" />
        <div onMouseDown={(e) => onResizeStart(e, 'sw')} className="absolute bottom-0 left-0 w-4 h-4 cursor-sw-resize hover:bg-violet-200/50" />
        </>}


      </div>
    );
  }

  return (
    <div className={cn(
      "nav-width-aware fixed left-0 top-0 h-screen border-r z-50 flex flex-col transition-all duration-300",
      "bg-white border-slate-200",
      "dark:bg-[#050505] dark:border-[rgba(0,255,136,0.2)]",
      "[data-theme='hacker']_&:bg-black [data-theme='hacker']_&:border-[#00ff00]",
      isCollapsed ? "w-[var(--collapsed-nav-width)]" : "w-64 lg:w-[var(--expanded-nav-width)]",
      "hidden md:flex" // Hide sidebar on mobile
    )} data-sidebar data-sidebar-collapsed={isCollapsed ? '' : undefined}>
      {!isCollapsed && onResize && <SidebarResizeHandle width={width} onResize={onResize} onDraggingChange={onResizeDraggingChange} />}
      {/* Logo */}
      <div data-sidebar-brand className={cn("flex items-center justify-between py-2 border-b border-slate-100", isCollapsed ? "px-px md:max-lg:grid md:max-lg:justify-center md:max-lg:justify-items-center" : "px-2")}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("order-last shrink-0", isCollapsed && "h-8 w-5")}
          data-sidebar-nav-toggle
          onClick={onToggle}
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar to icon toolbar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar to icon toolbar"}
        >
          {isCollapsed ? <ChevronRight aria-hidden="true" /> : <ChevronLeft aria-hidden="true" />}
        </Button>
        <div
          data-sidebar-logo
          className={cn("mr-auto flex min-w-0 items-center gap-2 cursor-pointer", isCollapsed && "md:max-lg:mr-0")}
          onClick={() => {
            if (isCollapsed) {
              onToggle?.();
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          title={isCollapsed ? "Expand sidebar" : "Go to top"}
        >
          <div className="size-8 shrink-0 overflow-hidden rounded-full border border-secondary bg-sidebar shadow-sm [&>video]:scale-125">
            <AnimatedBrandLogo
              fallback="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/5650186ed_SA_shield.png"
              className="block size-full object-cover"
            />
          </div>
          {!isCollapsed && (
            <span className="truncate font-bold text-xl text-slate-900">SaintAgent</span>
          )}
        </div>
        <div className={cn("flex shrink-0 items-center gap-1", isCollapsed && "md:max-lg:hidden")}>
          {!isCollapsed && !isTourPreview() && <Button variant="ghost" size="icon" title="Configure side navigation background" aria-label="Configure side navigation background" onClick={() => openSurfaceHero('sidebar', 'Side navigation')}><ImageIcon aria-hidden="true" /></Button>}
          {!isCollapsed && (
            <Button 
              variant="ghost" 
              size="icon"
              className="shrink-0 h-8 w-8"
              onClick={() => setIsPoppedOff(true)}
              title="Pop off panel"
            >
              <Maximize2 className="w-4 h-4 text-slate-400" />
            </Button>
          )}
        </div>
      </div>

      {!isTourPreview() && <SurfaceHeroLayer surface="sidebar" theme={theme} desktopOnly />}
      <ActivityTicker placement="sidebar" />
      <div className={cn('relative shrink-0 border-b', isCollapsed ? 'px-1' : 'px-2')}><BookmarkNavTab compact={isCollapsed} popover /></div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {renderSidebarContent(false)}
      </div>
      <SidebarQuickAccess catalog={ALL_NAV_ITEMS} {...{ profile, theme, notifications }} onStatusChange={async value => { await onStatusChange?.(value); setStatus(value); }} onThemeToggle={onThemeToggle} unreadCount={unreadMessages.length} leaderTier={profile?.leader_tier} compact={isCollapsed} sizing={sectionSize('quickAccess', false)} />
      {!isTourPreview() && <SidebarMemberInfo compact={isCollapsed} user={currentUser} {...{ profile, notifications }} mode={sidebarMode} onModeChange={changeMemberMode} />}
      <SidebarNavFooter compact={isCollapsed} onChange={value => changeSidebarMode(value, isCollapsed)} />

      {/* Nav popup */}
      {navPopupOpen && (
        <FloatingPanel 
          title={navPopupCollapsed ? "" : "Quick Navigation"} 
          onClose={() => setNavPopupOpen(false)}
          collapsedWidth={navPopupCollapsed ? 72 : 420}
          headerExtra={
            <button
              onClick={(e) => {
                e.stopPropagation();
                setNavPopupCollapsed(!navPopupCollapsed);
              }}
              className="p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
              title={navPopupCollapsed ? "Expand" : "Collapse to icons"}
            >
              {navPopupCollapsed ? <ChevronRight className="w-4 h-4 text-slate-600" /> : <ChevronLeft className="w-4 h-4 text-slate-600" />}
            </button>
          }
        >
          <div className={cn("space-y-1 p-2", navPopupCollapsed && "p-1")}>
            <BookmarkNavTab compact={navPopupCollapsed} onNavigate={() => setNavPopupOpen(false)} />
            <TooltipProvider delayDuration={100}>
              {NAV_ITEMS.filter(item => {
                if (item.adminOnly && currentUser?.role !== 'admin') return false;
                return true;
              }).map((item) => {
                const isLeaderLocked = item.id === 'leader' && profile?.leader_tier !== 'verified144k';
                const isLocked = item.locked || isLeaderLocked;
                const ItemIcon = item.Icon;
                const linkContent = (
                  <Link
                    key={item.id}
                    to={isLocked ? '#' : createPageUrl(item.page)}
                    onClick={(e) => {
                      if (isLocked) { e.preventDefault(); return; }
                      if (item.action === 'openGallery') {
                        e.preventDefault();
                        document.dispatchEvent(new CustomEvent('openHeroGallery', { detail: { startIndex: 0 } }));
                      }
                      // Don't close popup on navigation - keep it open until user closes it
                    }}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2 rounded-lg transition-all",
                      currentPage === item.id 
                        ? "bg-violet-100 text-violet-700" 
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                      isLocked && "opacity-60 cursor-not-allowed",
                      navPopupCollapsed && "px-2 py-2 justify-center"
                    )}
                  >
                    {ItemIcon && <ItemIcon className="w-4 h-4 shrink-0" />}
                    {!navPopupCollapsed && <span className="text-sm font-medium">{t(item.label)}</span>}
                    {!navPopupCollapsed && isLocked && <Lock className="w-3 h-3 ml-auto text-slate-400" />}
                  </Link>
                );
                
                if (navPopupCollapsed) {
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>
                        {linkContent}
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        <p className="text-sm font-medium">{t(item.label)}</p>
                      </TooltipContent>
                    </Tooltip>
                  );
                }
                return linkContent;
              })}
            </TooltipProvider>
          </div>
          
          {/* Theme Dots at Bottom */}
          <div className="border-t border-slate-100 p-3">
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => onThemeToggle('light')}
                className={cn(
                  "w-6 h-6 rounded-full border-2 transition-all",
                  theme === 'light' 
                    ? "bg-white border-violet-500 ring-2 ring-violet-200" 
                    : "bg-white border-[#00ff88] hover:ring-4 hover:ring-[#00ff88]/40"
                )}
                style={{ 
                  boxShadow: theme !== 'light' 
                    ? '0 0 8px rgba(0, 255, 136, 0.5), 0 0 0 3px rgba(0, 255, 136, 0.25)' 
                    : undefined 
                }}
                title="Light theme"
              />
              <button
                onClick={() => onThemeToggle('dark')}
                className={cn(
                  "w-6 h-6 rounded-full border-2 transition-all",
                  theme === 'dark' 
                    ? "bg-slate-800 border-[#00ff88] ring-4 ring-[#00ff88]/50" 
                    : "bg-slate-800 border-[#00ff88] hover:ring-4 hover:ring-[#00ff88]/40"
                )}
                style={{ boxShadow: '0 0 8px rgba(0, 255, 136, 0.5), 0 0 0 3px rgba(0, 255, 136, 0.25)' }}
                title="Dark theme"
              />
              <button
                onClick={() => onThemeToggle('hacker')}
                className={cn(
                  "w-6 h-6 rounded-full border-2 transition-all",
                  theme === 'hacker' 
                    ? "bg-[#00ff00] border-[#00ff00] ring-4 ring-[#00ff00]/50" 
                    : "bg-[#00ff00] border-[#00ff00] hover:ring-4 hover:ring-[#00ff00]/40"
                )}
                style={{ boxShadow: '0 0 8px rgba(0, 255, 0, 0.6), 0 0 0 3px rgba(0, 255, 0, 0.3)' }}
                title="Hacker theme"
              />

            </div>
          </div>
        </FloatingPanel>
      )}

      {/* Presence popup - includes all bottom section content */}
      {presencePopupOpen && (
        <FloatingPanel title="Presence & Settings" onClose={() => setPresencePopupOpen(false)}>
          <div className="p-4 space-y-3">
            <BookmarkNavTab onNavigate={() => setPresencePopupOpen(false)} />
            {/* RP & Rank */}
            {profile && (
              <div className="flex items-center justify-between px-1 py-1 bg-violet-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-violet-500" />
                  <span className="text-xs font-semibold text-violet-700">{profile.rank_points || profile.rp_points || 0} RP</span>
                </div>
                <span className="text-xs font-medium capitalize text-violet-600 bg-violet-100 px-2 py-0.5 rounded-full">{(profile.rank_code && RP_LADDER.find(r => r.code === profile.rank_code)?.title) || (profile.rp_rank_code && RP_LADDER.find(r => r.code === profile.rp_rank_code)?.title) || getRPRank(profile.rank_points || profile.rp_points || 0).title}</span>
              </div>
            )}

            {/* Status */}
            <div className="flex items-center gap-3">
              <div className={cn("w-3 h-3 rounded-full animate-pulse", statusOption?.color)} />
              <Select value={status} onValueChange={handleStatusChange}>
                <SelectTrigger className="h-9 text-sm text-slate-900 dark:text-white dark:border-[rgba(0,255,136,0.3)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-[#0a0a0a] dark:border-[rgba(0,255,136,0.3)]">
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-slate-900 dark:text-white dark:hover:bg-[rgba(0,255,136,0.1)]">
                      <div className="flex items-center gap-2">
                        <div className={cn("w-2 h-2 rounded-full", opt.color)} />
                        {opt.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* DM Policy */}
            <div className="flex items-center gap-3">
              <MessageCircle className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              <Select value={dmPolicy} onValueChange={handleDMChange}>
                <SelectTrigger className="h-9 text-sm text-slate-900 dark:text-white dark:border-[rgba(0,255,136,0.3)]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-[#0a0a0a] dark:border-[rgba(0,255,136,0.3)]">
                  {DM_POLICY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-slate-900 dark:text-white dark:hover:bg-[rgba(0,255,136,0.1)]">
                      DMs: {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Theme Toggle - Collapsible */}
            <Collapsible open={themeOpen} onOpenChange={setThemeOpen}>
              <CollapsibleTrigger className="w-full flex items-center justify-between mt-2 py-1.5 px-1 rounded-lg hover:bg-slate-50">
                <span className="text-xs font-semibold text-slate-900 uppercase tracking-wide">Theme</span>
                {themeOpen ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2 space-y-2">
                <RadioGroup value={theme} onValueChange={onThemeToggle} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="light" id="popup-theme-light" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-theme-light" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5 flex-1">
                      <Sun className="w-3.5 h-3.5 text-amber-500" /> Light
                      <span className="ml-auto text-xs text-slate-400">(Artist)</span>
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="dark" id="popup-theme-dark" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-theme-dark" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5 flex-1">
                      <Moon className="w-3.5 h-3.5 text-indigo-500" /> Dark
                      <span className="ml-auto text-xs text-slate-400">(Less)</span>
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="hacker" id="popup-theme-hacker" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-theme-hacker" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5 flex-1">
                      <Terminal className="w-3.5 h-3.5 text-green-500" /> Hacker
                      <span className="ml-auto text-xs text-slate-400">(None)</span>
                    </Label>
                  </div>

                </RadioGroup>
              </CollapsibleContent>
            </Collapsible>

            {/* Background Effects - only for dark and hacker themes */}
            {theme !== 'light' && (
            <Collapsible open={bgEffectOpen} onOpenChange={setBgEffectOpen}>
              <CollapsibleTrigger className="w-full flex items-center justify-between mt-2 py-1.5 px-1 rounded-lg hover:bg-slate-50">
                <span className="text-xs font-semibold text-slate-900 uppercase tracking-wide">Background Effect</span>
                {bgEffectOpen ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-2 space-y-2">
                <RadioGroup value={bgEffect} onValueChange={setBgEffect} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="matrix" id="popup-bg-matrix" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-bg-matrix" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-green-500" /> Matrix Rain
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="starfield" id="popup-bg-starfield" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-bg-starfield" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-teal-400" /> Star Field
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="nebula" id="popup-bg-nebula" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-bg-nebula" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5">
                      <Cloud className="w-3.5 h-3.5 text-purple-500" /> Nebula
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="circuit" id="popup-bg-circuit" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-bg-circuit" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5">
                      <Waves className="w-3.5 h-3.5 text-cyan-500" /> Circuit
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="fractal" id="popup-bg-fractal" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-bg-fractal" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-pink-500" /> Fractal
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="off" id="popup-bg-off" className="h-3.5 w-3.5" />
                    <Label htmlFor="popup-bg-off" className="text-sm text-slate-900 cursor-pointer flex items-center gap-1.5">
                      <Ban className="w-3.5 h-3.5 text-slate-400" /> Off
                    </Label>
                  </div>
                </RadioGroup>

                {/* Speed & Brightness sliders for animated effects */}
                {bgEffect !== 'off' && (
                  <div className="mt-3 space-y-3 pt-3 border-t border-slate-100">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-slate-600">Speed</Label>
                        <span className="text-xs text-slate-500">{matrixSpeed.toFixed(1)}x</span>
                      </div>
                      <Slider
                        value={[matrixSpeed]}
                        onValueChange={([v]) => setMatrixSpeed(v)}
                        min={0.2}
                        max={3}
                        step={0.1}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-slate-600">Brightness</Label>
                        <span className="text-xs text-slate-500">{Math.round(matrixBrightness * 100)}%</span>
                      </div>
                      <Slider
                        value={[matrixBrightness]}
                        onValueChange={([v]) => setMatrixBrightness(v)}
                        min={0.1}
                        max={1}
                        step={0.05}
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-slate-600">Variance</Label>
                        <span className="text-xs text-slate-500">{Math.round(matrixVariance * 100)}%</span>
                      </div>
                      <Slider
                        value={[matrixVariance]}
                        onValueChange={([v]) => setMatrixVariance(v)}
                        min={0}
                        max={1}
                        step={0.05}
                        className="w-full"
                      />
                    </div>
                  </div>
                )}
              </CollapsibleContent>
            </Collapsible>
            )}

            {/* Profile Link */}
            <Link
              to={createPageUrl('Profile')}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all mt-2 bg-violet-50 hover:bg-violet-100 text-violet-700"
              onClick={() => setPresencePopupOpen(false)}
            >
              {profile?.avatar_url ? (
                <Avatar className="w-6 h-6">
                  <AvatarImage src={profile.avatar_url} />
                  <AvatarFallback className="text-xs">{profile?.display_name?.charAt(0)}</AvatarFallback>
                </Avatar>
              ) : (
                <User className="w-5 h-5" />
              )}
              <span className="font-medium text-sm">My Profile</span>
            </Link>
          </div>
        </FloatingPanel>
      )}



      {/* Bottom Expand/Collapse Chevron */}
      <button
        data-sidebar-nav-toggle
        onClick={onToggle}
        className={cn(
          "mt-auto h-10 shrink-0 flex items-center justify-center",
          "bg-gradient-to-t from-violet-100 to-white/90 dark:from-slate-800 dark:to-slate-900/90",
          "border-t border-slate-200 dark:border-slate-700",
          "hover:from-violet-200 dark:hover:from-slate-700 transition-colors",
          "z-10"
        )}
        title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {isCollapsed ? (
          <ChevronRight className="w-5 h-5 text-violet-600 dark:text-violet-400" />
        ) : (
          <ChevronLeft className="w-5 h-5 text-violet-600 dark:text-violet-400" />
        )}
      </button>
    </div>
  );
}