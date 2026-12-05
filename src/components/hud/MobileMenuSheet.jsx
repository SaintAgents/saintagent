import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { createPageUrl } from '@/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { 
  Users, Target, ShoppingBag, Calendar, Settings, 
  Trophy, Folder, Radio, UserCircle, HelpCircle,
  Heart, Zap, LayoutDashboard, MessageSquare, Compass,
  UserPlus, BookOpen, Activity, Globe, Briefcase, PanelLeft, Orbit, Newspaper,
  LifeBuoy, MessagesSquare, Sun, Moon, Terminal,
  Video, Play, Award, GraduationCap, Library, CircleHelp,
  CalendarDays, ClipboardList, StickyNote, Shield, Coins, BarChart3,
  Ticket, Crown, Flame, User, Wrench, Headphones, MessageCircle,
  Handshake, Kanban, Pencil, Link2, UsersRound, Eye
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { getStoredViewMode, VIEW_MODE_CONFIG } from './DeckViewModeSelector';
import BookmarkNavTab from '@/components/hud/BookmarkNavTab';
import SidebarQuickAccess from '@/components/hud/SidebarQuickAccess';
import SidebarMemberInfo from '@/components/hud/SidebarMemberInfo';
import { ALL_NAV_ITEMS } from '@/components/hud/Sidebar';
import LanguageSwitcher from '@/components/language/LanguageSwitcher';
import { useLanguage } from '@/components/language/LanguageProvider';

// Full menu items with nav IDs for filtering - MUST MATCH Sidebar.jsx NAV_ITEMS
const menuItems = [
  { id: 'command', label: 'Command Deck', icon: LayoutDashboard, page: 'CommandDeck' },
  { id: 'observation', label: 'Observation Deck', icon: LayoutDashboard, page: 'ObservationDeck' },
  { id: 'watchlist', label: 'Watchlist', icon: Eye, page: 'Watchlist' },
  { id: 'saveditems', label: 'Saved Items', icon: Folder, page: 'SavedItems' },
  { id: 'intelligence', label: 'Saint Intelligence', icon: Compass, page: 'Intelligence' },
  { id: 'betafeedback', label: 'Beta Feedback', icon: MessageCircle, page: 'BetaFeedback' },
  { id: 'forum', label: 'Forum', icon: MessagesSquare, page: 'Forum' },
  { id: 'initiations', label: 'Initiations', icon: Flame, page: 'Initiations' },
  { id: 'quests', label: 'Quests', icon: Zap, page: 'Quests' },
  { id: 'synchronicity', label: 'Synchronicity', icon: Orbit, page: 'SynchronicityEngine' },
  { id: 'gamification', label: 'Gamification', icon: Trophy, page: 'Gamification' },
  { id: 'mentorship', label: 'Mentorship', icon: GraduationCap, page: 'Mentorship' },
  { id: 'matches', label: 'Matches', icon: Heart, page: 'Matches' },
  { id: 'meetings', label: 'Meetings', icon: Calendar, page: 'Meetings' },
  { id: 'conferences', label: 'Conference Portal', icon: Headphones, page: 'ConferencePortal' },
  { id: 'missions', label: 'Missions', icon: Target, page: 'Missions' },
  { id: 'teams', label: 'Teams & Guilds', icon: UsersRound, page: 'Teams' },
  { id: 'projects', label: 'Projects', icon: Folder, page: 'Projects' },
  { id: 'projecttrack', label: 'Project Track', icon: Kanban, page: 'ProjectTrack' },
  { id: 'profiles', label: 'Profiles', icon: Users, page: 'Profiles' },
  { id: 'crm', label: 'Contact Network', icon: Handshake, page: 'CRM' },
  { id: 'deals', label: 'Deals', icon: Briefcase, page: 'Deals' },
  { id: 'activity', label: 'Activity Feed', icon: Activity, page: 'ActivityFeed' },
  { id: 'communityfeed', label: 'Community', icon: Compass, page: 'CommunityFeed' },
  { id: 'collaborators', label: 'Collaborators', icon: UserPlus, page: 'FindCollaborators' },
  { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag, page: 'Marketplace' },
  { id: 'messages', label: 'Messages', icon: MessageSquare, page: 'Messages' },
  { id: 'events', label: 'Events', icon: CalendarDays, page: 'Events' },
  { id: 'leader', label: 'Leader Channel', icon: Radio, page: 'LeaderChannel' },
  { id: 'circles', label: 'Circles', icon: UserCircle, page: 'Circles' },
  { id: 'studio', label: 'Studio', icon: Pencil, page: 'Studio' },
  { id: 'contentstudio', label: 'Content Studio', icon: Wrench, page: 'ContentStudio' },
  { id: 'affiliate', label: 'Affiliate', icon: Link2, page: 'AffiliateCenter' },
  { id: 'news', label: 'News', icon: Newspaper, page: 'News' },
  { id: 'videos', label: 'Videos', icon: Video, page: 'Videos' },
  { id: 'spirittube', label: 'Spirit Tube', icon: Play, page: 'SpiritTube' },
  { id: 'broadcast', label: 'Broadcast', icon: Radio, page: 'Broadcast' },
  { id: 'leaderboards', label: 'Leaderboards', icon: Award, page: 'Leaderboards' },
  { id: 'learninghub', label: 'Learning Hub', icon: BookOpen, page: 'LearningHub' },
  { id: 'resourcehub', label: 'Resources', icon: Library, page: 'ResourceHub' },
  { id: 'documentvault', label: 'Document Vault', icon: Library, page: 'DocumentVault' },
  { id: 'advice', label: 'Advice', icon: CircleHelp, page: 'Advice' },
  { id: 'datingmatches', label: 'Dating', icon: Heart, page: 'DatingMatches' },
  { id: 'schedule', label: 'Schedule', icon: CalendarDays, page: 'Schedule' },
  { id: 'dailyops', label: 'Daily Ops', icon: ClipboardList, page: 'DailyOps' },
  { id: 'notes', label: 'Notes', icon: StickyNote, page: 'Notes' },
  { id: 'drx', label: 'Digital Rights', icon: Shield, page: 'DigitalRightsExchange' },
  { id: 'gggcrypto', label: 'GGG Crypto', icon: Coins, page: 'GGGCrypto' },
  { id: 'g3dex', label: 'G3 DEX', icon: BarChart3, page: 'G3Dex' },
  { id: 'treasury', label: 'Treasury', icon: Globe, page: 'GaiaGlobalTreasury' },
  { id: 'lottery', label: 'Lottery', icon: Ticket, page: 'Lottery' },
  { id: 'authority144', label: 'Authority 144K', icon: Crown, page: 'Authority144' },
  { id: 'topgggmission', label: 'Top GGG Mission', icon: Flame, page: 'TopGGGMission' },
  { id: 'profile', label: 'Profile', icon: User, page: 'Profile' },
  { id: 'settings', label: 'Settings', icon: Settings, page: 'Settings' },
  { id: 'faq', label: 'Help & FAQ', icon: HelpCircle, page: 'FAQ' },
  { id: 'support', label: 'Support', icon: Headphones, page: null, action: 'openSupport' },
  { id: 'globalchat', label: 'Global Chat', icon: MessagesSquare, action: 'openGlobalChat' },
];

const SIMPLE_NAV_IDS = [
  'command', 'observation', 'missions', 'projects', 'meetings', 'conferences', 'messages', 'matches',
  'communityfeed', 'marketplace', 'events', 'activity', 'affiliate', 'broadcast', 'profile', 'settings'
];

export default function MobileMenuSheet({ open, onOpenChange, theme: currentTheme, leaderTier, profile, notifications, onStatusChange }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { data: unreadMessages = [] } = useQuery({ queryKey: ['unreadMessages', profile?.user_id || user?.email], enabled: false });
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState(getStoredViewMode);
  const [menuMode, setMenuMode] = useState(() => {
    try { return localStorage.getItem('mobileMenuMode') || 'simple'; } catch { return 'simple'; }
  });
  const switchTheme = (themeId) => {
    localStorage.setItem('theme', themeId);
    document.documentElement.setAttribute('data-theme', themeId);
    window.dispatchEvent(new CustomEvent('themeChange', { detail: { theme: themeId } }));
  };

  // Listen for view mode changes
  useEffect(() => {
    const handleViewModeChange = (e) => {
      if (e.detail?.viewMode) {
        setViewMode(e.detail.viewMode);
      }
    };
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

  const handleMenuModeChange = (mode) => {
    setMenuMode(mode);
    try { localStorage.setItem('mobileMenuMode', mode); } catch {}
  };

  // Filter menu items based on mobile simple/advanced toggle
  // When mobile toggle is "advanced", show ALL pages regardless of Command Deck view mode
  const filteredMenuItems = menuItems.filter(item => {
    if (menuMode === 'simple' && !SIMPLE_NAV_IDS.includes(item.id)) return false;
    // Advanced mode = show everything
    return true;
  });

  // Toggle left sidebar (icons only)
  const toggleLeftSidebar = () => {
    setLeftSidebarOpen(!leftSidebarOpen);
    onOpenChange(false);
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="flex h-[60vh] flex-col gap-0 rounded-t-3xl p-0 bg-white dark:bg-[#0a0a0a]">
          <SheetHeader className="shrink-0 p-3 border-b border-slate-200 dark:border-[#00ff88]/20">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-slate-900 dark:text-white">{t('Menu')}</SheetTitle>
              <div className="flex items-center gap-2 mr-6">
                {/* Theme switcher */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 gap-0.5">
                  {[
                    { id: 'light', Icon: Sun, label: 'Light', activeClass: 'bg-white text-amber-600 shadow-sm', iconColor: 'text-amber-500' },
                    { id: 'dark', Icon: Moon, label: 'Dark', activeClass: 'bg-slate-700 text-blue-300 shadow-sm', iconColor: 'text-indigo-400' },
                    { id: 'hacker', Icon: Terminal, label: 'Hack', activeClass: 'bg-black text-green-400 shadow-sm', iconColor: 'text-green-500' },
                  ].map(option => (
                    <button
                      key={option.id}
                      onClick={() => switchTheme(option.id)}
                      className={cn(
                        "flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold transition-all",
                        currentTheme === option.id ? option.activeClass : "text-slate-500 dark:text-slate-400"
                      )}
                    >
                      <option.Icon className={cn("w-3 h-3", currentTheme === option.id ? undefined : option.iconColor)} />
                      {t(option.label)}
                    </button>
                  ))}
                </div>
                {/* Simple / Advanced toggle */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                  <button
                    onClick={() => handleMenuModeChange('simple')}
                    className={cn(
                      "px-2 py-1 rounded-md text-[10px] font-semibold transition-all",
                      menuMode === 'simple'
                        ? "bg-white dark:bg-violet-600 text-violet-700 dark:text-white shadow-sm"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                    )}
                  >
                    {t('Simple')}
                  </button>
                  <button
                    onClick={() => handleMenuModeChange('advanced')}
                    className={cn(
                      "px-2 py-1 rounded-md text-[10px] font-semibold transition-all",
                      menuMode === 'advanced'
                        ? "bg-white dark:bg-violet-600 text-violet-700 dark:text-white shadow-sm"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                    )}
                  >
                    {t('Adv')}
                  </button>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleLeftSidebar}
                  className="gap-1 text-[10px] px-2 h-7"
                >
                  <PanelLeft className="w-3.5 h-3.5" />
                  {t('Nav')}
                </Button>
              </div>
            </div>
            <LanguageSwitcher mobile />
          </SheetHeader>
          <div className="max-h-[40dvh] shrink-0 overflow-y-auto px-3">
            <BookmarkNavTab onNavigate={() => onOpenChange(false)} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <div className="grid grid-cols-4 gap-2">
              {filteredMenuItems.map((item) => {
                const Icon = item.icon;
                
                // Handle action items (Support, Global Chat)
                if (item.action) {
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onOpenChange(false);
                        if (item.action === 'openSupport') {
                          document.dispatchEvent(new CustomEvent('openRightSideTab', { detail: { tab: 'help' } }));
                        } else if (item.action === 'openGlobalChat') {
                          document.dispatchEvent(new CustomEvent('openRightSideTab', { detail: { tab: 'chat' } }));
                        }
                      }}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1 p-2 rounded-lg",
                        "bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700",
                        "hover:bg-violet-50 dark:hover:bg-violet-900/30 hover:border-violet-300 dark:hover:border-[#00ff88]/30",
                        "transition-all active:scale-95"
                      )}
                    >
                      <Icon className="w-5 h-5 text-violet-600 dark:text-[#00ff88]" />
                      <span className="text-[9px] font-medium text-slate-700 dark:text-slate-300 text-center leading-tight">{t(item.label)}</span>
                    </button>
                  );
                }
                
                return (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    onClick={() => onOpenChange(false)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1 p-2 rounded-lg",
                      "bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700",
                      "hover:bg-violet-50 dark:hover:bg-violet-900/30 hover:border-violet-300 dark:hover:border-[#00ff88]/30",
                      "transition-all active:scale-95"
                    )}
                  >
                    <Icon className="w-5 h-5 text-violet-600 dark:text-[#00ff88]" />
                    <span className="text-[9px] font-medium text-slate-700 dark:text-slate-300 text-center leading-tight">{t(item.label)}</span>
                  </Link>
                );
              })}
            </div>
          </div>
          <SidebarQuickAccess catalog={ALL_NAV_ITEMS} {...{ leaderTier, profile, notifications, onStatusChange }} theme={currentTheme} onThemeToggle={switchTheme} unreadCount={unreadMessages.length} onNavigate={() => onOpenChange(false)} />
          <SidebarMemberInfo {...{ profile, user, notifications }} mode={menuMode} onModeChange={handleMenuModeChange} onNavigate={() => onOpenChange(false)} />
        </SheetContent>
      </Sheet>

      {/* Left Sidebar - Icons Only */}
      {leftSidebarOpen && (
        <div 
          className="fixed inset-0 z-[200] md:hidden"
          onClick={() => setLeftSidebarOpen(false)}
        >
          <div className="absolute inset-0 bg-black/50" />
          <div 
            className="absolute left-0 top-0 bottom-0 flex w-[var(--collapsed-nav-width)] flex-col bg-white dark:bg-[#0a0a0a] border-r border-slate-200 dark:border-[#00ff88]/20 py-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0"><BookmarkNavTab compact onNavigate={() => setLeftSidebarOpen(false)} /></div>
            <div className="min-h-0 flex-1 overflow-y-auto">
            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  onClick={() => setLeftSidebarOpen(false)}
                  className={cn(
                    "flex items-center justify-center w-12 h-12 mx-auto my-1 rounded-lg",
                    "hover:bg-violet-50 dark:hover:bg-violet-900/30",
                    "transition-all active:scale-95"
                  )}
                  title={t(item.label)}
                >
                  <Icon className="w-5 h-5 text-violet-600 dark:text-[#00ff88]" />
                </Link>
              );
            })}
            </div>
            <SidebarQuickAccess catalog={ALL_NAV_ITEMS} {...{ leaderTier, profile, notifications, onStatusChange }} theme={currentTheme} onThemeToggle={switchTheme} unreadCount={unreadMessages.length} compact onNavigate={() => setLeftSidebarOpen(false)} />
            <SidebarMemberInfo compact {...{ profile, user, notifications }} mode={menuMode} onModeChange={handleMenuModeChange} onNavigate={() => setLeftSidebarOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}