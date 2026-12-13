import React, { useState, useEffect } from 'react';
import { isTourPreview } from '@/components/tour/tourPreviewTargets';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from "@/lib/utils";
import { useAuth } from '@/lib/AuthContext';
import { isSharedCirclePost } from '@/lib/authReturnTo';
import Sidebar from '@/components/hud/Sidebar';
import { clampSidebarWidth, COLLAPSED_SIDEBAR_WIDTH, DEFAULT_SIDEBAR_WIDTH } from '@/components/hud/SidebarResizeHandle';
import TopBar from '@/components/hud/TopBar';
import QuickCreateModal from '@/components/hud/QuickCreateModal';
import CommandCanopy from '@/components/canopy/CommandCanopy';
import ProfileDrawer from '@/components/ProfileDrawer';
import SearchModal from '@/components/SearchModal';
import AdvancedSearchModal from '@/components/search/AdvancedSearchModal';
import { isMemberDirectoryQuery } from '@/components/search/useMemberSearch';
import FloatingChatWidget from '@/components/FloatingChatWidget';
import FloatingPanel from '@/components/hud/FloatingPanel';
import ProjectDetailCard from '@/components/projects/ProjectDetailCard';
import DatingMatchesPopup from '@/components/hud/DatingMatchesPopup';
import GlobalSidePanelNudge from '@/components/hud/GlobalSidePanelNudge';
import SidePanel from '@/components/hud/SidePanel';

import GlobalPhotoViewer from '@/components/profile/GlobalPhotoViewer';
import HeroGalleryViewer from '@/components/hud/HeroGalleryViewer';
import { useLiveStatus } from '@/components/community/LiveStatusIndicator';
import ErrorBoundary from '@/components/ErrorBoundary';
import MobileTabBar from '@/components/hud/MobileTabBar';
import MobilePullRefresh from '@/components/hud/MobilePullRefresh';
import MobileWalletSheet from '@/components/hud/MobileWalletSheet';
import MobileMenuSheet from '@/components/hud/MobileMenuSheet';
import FullscreenMatchesSwiper from '@/components/hud/FullscreenMatchesSwiper';
import MobileCloseButton from '@/components/hud/MobileCloseButton';
import LiveAchievementToasts from '@/components/gamification/LiveAchievementToasts';
import LiveActivity from '@/components/live/LiveActivity';
import VideoBackgroundLayer from '@/components/hud/VideoBackgroundLayer';
import VideoBackgroundToolbar from '@/components/hud/VideoBackgroundToolbar';
import SurfaceHeroControls from '@/components/hero/SurfaceHeroControls';
import SurfaceOpacityController from '@/components/hud/SurfaceOpacityController';

import MeetingReminderService from '@/components/MeetingReminderService';
import { createPageUrl } from '@/utils';
import FirstVisitTour from '@/components/tour/FirstVisitTour';
import ResumeOnboardingBanner from '@/components/onboarding/ResumeOnboardingBanner';
import WelcomeCourse from '@/components/tour/WelcomeCourse';
import WalkthroughManager from '@/components/walkthrough/WalkthroughManager';
import AnnouncementBanner from '@/components/hud/AnnouncementBanner';
import LiveBroadcastBanner from '@/components/hud/LiveBroadcastBanner';

import GlobalAlertPopup from '@/components/hud/GlobalAlertPopup';
import LearnTutorialPopup from '@/components/hud/LearnTutorialPopup';

import CanvasBackgrounds from '@/components/hud/CanvasBackgrounds';
import LightThemeBackgroundRotator from '@/components/hud/LightThemeBackgroundRotator';

const PUBLIC_PAGES = ['Join', 'join', 'SignUp', 'Welcome', 'Onboarding', 'Terms', 'FAQ', 'Home', 'home', 'DemoPreview', 'Landing', 'Login', 'Register', 'ForgotPassword', 'ResetPassword'];

// Tiny component to set data-bg-active on <html> when light theme has canvas effects
function LightBgActiveFlag({ theme, bgEffect }) {
  React.useEffect(() => {
    // Light theme NEVER has bg-active - canvas effects are disabled for light theme
    document.documentElement.removeAttribute('data-bg-active');
    return () => document.documentElement.removeAttribute('data-bg-active');
  }, [theme, bgEffect]);
  return null;
}

// Global hacker theme draggable popup handler
function useHackerDraggablePopups() {
  useEffect(() => {
    const handleThemeChange = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      if (theme !== 'hacker') return;
      
      // Find all dialogs and make them draggable
      const setupDraggable = (el) => {
        if (el.dataset.hackerDraggable) return;
        el.dataset.hackerDraggable = 'true';
        
        let isDragging = false;
        let startX = 0, startY = 0;
        let offsetX = 0, offsetY = 0;
        
        const onMouseDown = (e) => {
          if (e.target.closest('button, input, textarea, select, a, [role="button"]')) return;
          isDragging = true;
          startX = e.clientX - offsetX;
          startY = e.clientY - offsetY;
          el.style.transition = 'none';
        };
        
        const onMouseMove = (e) => {
          if (!isDragging) return;
          e.preventDefault();
          offsetX = e.clientX - startX;
          offsetY = e.clientY - startY;
          el.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;
        };
        
        const onMouseUp = () => {
          isDragging = false;
          el.style.transition = '';
        };
        
        el.addEventListener('mousedown', onMouseDown);
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        
        // Touch support
        el.addEventListener('touchstart', (e) => {
          if (e.target.closest('button, input, textarea, select, a, [role="button"]')) return;
          isDragging = true;
          startX = e.touches[0].clientX - offsetX;
          startY = e.touches[0].clientY - offsetY;
          el.style.transition = 'none';
        });
        document.addEventListener('touchmove', (e) => {
          if (!isDragging) return;
          offsetX = e.touches[0].clientX - startX;
          offsetY = e.touches[0].clientY - startY;
          el.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;
        });
        document.addEventListener('touchend', onMouseUp);
      };
      
      // Observe for new dialogs
      document.querySelectorAll('[role="dialog"]:not([data-managed-position]), [data-radix-dialog-content]:not([data-managed-position])').forEach(setupDraggable);
    };
    
    // Run on theme changes and periodically check for new dialogs
    const observer = new MutationObserver(() => {
      if (document.documentElement.getAttribute('data-theme') === 'hacker') {
        document.querySelectorAll('[role="dialog"]:not([data-managed-position]), [data-radix-dialog-content]:not([data-managed-position])').forEach(el => {
          if (!el.dataset.hackerDraggable) {
            el.dataset.hackerDraggable = 'true';
            let isDragging = false;
            let startX = 0, startY = 0;
            let offsetX = 0, offsetY = 0;
            
            el.addEventListener('mousedown', (e) => {
              if (e.target.closest('button, input, textarea, select, a, [role="button"]')) return;
              isDragging = true;
              startX = e.clientX - offsetX;
              startY = e.clientY - offsetY;
              el.style.transition = 'none';
            });
            
            document.addEventListener('mousemove', (e) => {
              if (!isDragging) return;
              e.preventDefault();
              offsetX = e.clientX - startX;
              offsetY = e.clientY - startY;
              el.style.transform = `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px))`;
            });
            
            document.addEventListener('mouseup', () => {
              isDragging = false;
              el.style.transition = '';
            });
          }
        });
      }
    });
    
    observer.observe(document.body, { childList: true, subtree: true });
    handleThemeChange();
    
    return () => observer.disconnect();
  }, []);
}

// Authenticated layout with all the hooks - only used for protected pages
function AuthenticatedLayout({ children, currentPageName }) {
  const tourPreview = isTourPreview();
  // Enable hacker theme draggable popups
  useHackerDraggablePopups();
  
  const [sidebarCollapsed, _setSC] = useState(() => {
      if (tourPreview) return false;
      if (typeof window !== 'undefined') {
        if (window.innerWidth < 768) return true;
        try { const s = localStorage.getItem('sidebarCollapsed'); if (s !== null) return s === 'true'; } catch {}
      }
      return false;
    });
    const setSidebarCollapsed = (v) => { const val = typeof v === 'function' ? v(sidebarCollapsed) : v; _setSC(val); try { localStorage.setItem('sidebarCollapsed', String(val)); } catch {} };
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    if (tourPreview) return DEFAULT_SIDEBAR_WIDTH;
    try { return clampSidebarWidth(Math.round(Number(localStorage.getItem('expandedNavWidth'))) || DEFAULT_SIDEBAR_WIDTH); }
    catch { return DEFAULT_SIDEBAR_WIDTH; }
  });
  const [sidebarResizing, setSidebarResizing] = useState(false);
  useEffect(() => {
    if (tourPreview || sidebarResizing) return;
    try { localStorage.setItem('expandedNavWidth', String(sidebarWidth)); } catch {}
  }, [sidebarWidth, sidebarResizing, tourPreview]);
  const [topbarCollapsed, setTopbarCollapsed] = useState(false);
  const [topbarHidden, setTopbarHidden] = useState(false);
  const [canopyControl, setCanopyControl] = useState(null);
  const [mode, setMode] = useState('command');
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [openProfileUserIds, setOpenProfileUserIds] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [canopySearch, setCanopySearch] = useState('');
  const [floatingChat, setFloatingChat] = useState(null);
  const [theme, setActiveTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('theme');
      if (['light', 'dark', 'hacker', 'custom'].includes(saved)) return saved;
    } catch { /* system preference still applies */ }
    const android = /Android/i.test(window.navigator.userAgent);
    return android && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const setTheme = (nextTheme) => {
    setActiveTheme(nextTheme);
    if (!tourPreview) { try { localStorage.setItem('theme', nextTheme); } catch {} }
  };
  const [bgEffect, setBgEffect] = useState(() => {
    try { return localStorage.getItem('bgEffect') || 'off'; } catch { return 'off'; }
  });
  const [floatingSidePanelOpen, setFloatingSidePanelOpen] = useState(false);
      const [mobileWalletOpen, setMobileWalletOpen] = useState(false);
      const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
      const [fullscreenMatchesOpen, setFullscreenMatchesOpen] = useState(false);
      const queryClient = useQueryClient();

  // Listen for background effect changes from Sidebar
  useEffect(() => {
    const handleBgEffectChange = (e) => {
      if (e.detail?.effect) setBgEffect(e.detail.effect);
    };
    document.addEventListener('bgEffectChange', handleBgEffectChange);
    return () => document.removeEventListener('bgEffectChange', handleBgEffectChange);
  }, []);


        // Open/close multiple profile drawers (max 6)
        const openProfile = (id) => {
          if (!id) return;
          setOpenProfileUserIds((prev) => {
            const next = [...prev.filter((uid) => uid !== id), id];
            return next.length > 6 ? next.slice(next.length - 6) : next;
          });
        };
        const closeProfile = (id) => {
          setOpenProfileUserIds((prev) => prev.filter((uid) => uid !== id));
        };


  // Global profile click handler
  useEffect(() => {
    const handleProfileClick = (e) => {
      // Ignore clicks inside the open drawer
      if (e.target.closest('#profile-drawer')) return;
      // Support both explicit profile triggers and generic user-id tags
      const target = e.target.closest('[data-user-id], [data-open-profile]');
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        const id = target.getAttribute('data-user-id') || target.getAttribute('data-open-profile');
        if (id) openProfile(id);
      }
    };
    const handleOpenProfile = (e) => {
      if (e.detail?.userId) {
        openProfile(e.detail.userId);
      }
    };
    const handleOpenChat = (e) => {
      if (e.detail?.recipientId) {
        setFloatingChat({
          recipientId: e.detail.recipientId,
          recipientName: e.detail.recipientName || 'User',
          recipientAvatar: e.detail.recipientAvatar || '',
          draft: e.detail.draft,
          draftKey: e.detail.draft ? e.timeStamp : undefined
        });
      }
    };
    const handleOpenFloatingSidePanel = () => {
      setFloatingSidePanelOpen(true);
    };
    const handleOpenFullscreenMatches = () => {
      setFullscreenMatchesOpen(true);
    };
    const handleOpenProjectDetail = (e) => {
      if (e.detail?.project) {
        setSearchProject(e.detail.project);
      }
    };
    document.addEventListener('click', handleProfileClick);
    document.addEventListener('openProfile', handleOpenProfile);
    document.addEventListener('openFloatingChat', handleOpenChat);
    document.addEventListener('openFloatingSidePanel', handleOpenFloatingSidePanel);
    document.addEventListener('openFullscreenMatches', handleOpenFullscreenMatches);
    document.addEventListener('openProjectDetail', handleOpenProjectDetail);
    const openCommandSearch = (e) => { setCanopySearch(e.detail?.query || ''); setSearchOpen(true); };
    if (currentPageName === 'MyCommandCenter') document.addEventListener('openCommandGlobalSearch', openCommandSearch);
    return () => {
      document.removeEventListener('openCommandGlobalSearch', openCommandSearch);
      document.removeEventListener('click', handleProfileClick);
      document.removeEventListener('openProfile', handleOpenProfile);
      document.removeEventListener('openFloatingChat', handleOpenChat);
      document.removeEventListener('openFloatingSidePanel', handleOpenFloatingSidePanel);
      document.removeEventListener('openFullscreenMatches', handleOpenFullscreenMatches);
      document.removeEventListener('openProjectDetail', handleOpenProjectDetail);
    };
    }, []);

  // Sync manual theme changes made outside this layout.
  useEffect(() => {
    const handleExternalThemeChange = (e) => { if (e.detail?.theme) setActiveTheme(e.detail.theme); };
    window.addEventListener('themeChange', handleExternalThemeChange);
    return () => window.removeEventListener('themeChange', handleExternalThemeChange);
  }, []);

  React.useLayoutEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme);
      if (theme === 'custom') {
        const p = localStorage.getItem('custom_primary') || '#6366F1';
        const a = localStorage.getItem('custom_accent') || '#A5B4FC';
        document.documentElement.style.setProperty('--custom-primary', p);
        document.documentElement.style.setProperty('--custom-accent', a);
      }
    }
  }, [theme]);

  // Get current page ID for sidebar highlighting
  const getPageId = (pageName) => {
    const pageMap = {
      'CommandDeck': 'command',
      'ObservationDeck': 'observation',
      'Watchlist': 'watchlist',
      'DocumentVault': 'documentvault',
      'SavedItems': 'saveditems',
      'Intelligence': 'intelligence',
      'WisdomExchange': 'wisdom',
      'ConferencePortal': 'conferences',
      'Matches': 'matches',
      'Meetings': 'meetings',
      'Missions': 'missions',
      'Projects': 'projects',
      'FindCollaborators': 'collaborators',
      'Marketplace': 'marketplace',
      'LeaderChannel': 'leader',
      'Circles': 'circles',
      'Studio': 'studio',
      'Settings': 'settings',
      'Profile': 'profile',
    };
    return pageMap[pageName] || 'command';
  };

  // Use AuthContext as the single source of truth for current user
  // This avoids duplicate auth.me() calls that can get rate-limited and cause blank pages
  const { user: authUser, isLoadingAuth, navigateToLogin } = useAuth();
  const currentUser = authUser;

  const { data: profiles, isSuccess: profileReady } = useQuery({
    queryKey: ['myProfile', currentUser?.email],
    queryFn: async () => {
              return base44.entities.UserProfile.filter({ user_id: currentUser.email }, '-updated_date', 1);
            },
    enabled: !!currentUser?.email,
    staleTime: 0, // Always fetch fresh on mount
    gcTime: 600000,
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
    refetchInterval: false,
    retry: 1,
  });
  const profile = profiles?.[0];
  const cmdViewMode = profile?.command_deck_layout?.view_mode;

  // Heartbeat DISABLED to reduce rate limits
  // useEffect(() => {
  //   if (!profile?.id) return;
  //   const update = async () => {
  //     await base44.entities.UserProfile.update(profile.id, { last_seen_at: new Date().toISOString() });
  //   };
  //   update();
  //   const i = setInterval(update, 300000);
  //   return () => clearInterval(i);
  // }, [profile?.id]);

  // Initialize live status tracking
  useLiveStatus(!tourPreview, profile);

  // Fetch notifications with real-time subscription (rely on subscription for updates)
  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', currentUser?.email],
    queryFn: () => base44.entities.Notification.filter({ user_id: currentUser.email }, '-created_date', 30),
    enabled: !!currentUser?.email,
    staleTime: 300000,
    gcTime: 600000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: false,
  });

  // Real-time notification subscription
  useEffect(() => {
    if (!currentUser?.email) return;
    const unsubscribe = base44.entities.Notification.subscribe((event) => {
      if (event.type === 'create' && event.data?.user_id === currentUser.email) {
        queryClient.invalidateQueries({ queryKey: ['notifications', currentUser.email] });
      } else if (event.type === 'delete') {
        queryClient.invalidateQueries({ queryKey: ['notifications', currentUser.email] });
      }
    });
    return unsubscribe;
  }, [currentUser?.email, queryClient]);

  // Onboarding progress for redirect - cached heavily
  const { data: onboardingRecords, isLoading: onboardingLoading, isError: onboardingError, isFetched: onboardingFetched } = useQuery({
    queryKey: ['onboardingProgress', currentUser?.email],
    queryFn: () => base44.entities.OnboardingProgress.filter({ user_id: currentUser.email }),
    enabled: !!currentUser?.email,
    staleTime: 3600000, // Cache for 60 minutes
    gcTime: 7200000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: 1,
  });
  const onboarding = onboardingRecords?.[0];
  const initialWelcome = React.useRef(false);
  useEffect(() => {
    if (onboarding?.welcome_overview_pending) initialWelcome.current = true;
  }, [onboarding?.welcome_overview_pending]);

  // Proactively sync localStorage when onboarding data arrives as complete
  useEffect(() => {
    if (onboarding?.status === 'complete' || onboarding?.status === 'skipped') {
      try { localStorage.setItem('onboardingComplete', '1'); } catch {}
    }
  }, [onboarding?.status]);

  // Safety: if onboarding query hasn't resolved after 5 seconds for a new user,
  // redirect to onboarding rather than spinning forever
  const [onboardingTimeout, setOnboardingTimeout] = useState(false);
  useEffect(() => {
    if (!currentUser?.email) return;
    const timer = setTimeout(() => setOnboardingTimeout(true), 5000);
    return () => clearTimeout(timer);
  }, [currentUser?.email]);



  const handleStatusChange = async (status) => {
    if (profile) {
      await base44.entities.UserProfile.update(profile.id, { status });
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      await queryClient.invalidateQueries({ queryKey: ['myProfile', currentUser.email] });
    }
  };

  const handleDMPolicyChange = async (dm_policy) => {
    if (profile) {
      await base44.entities.UserProfile.update(profile.id, { dm_policy });
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
    }
  };



  const handleSearch = () => {
    setCanopySearch('');
    setSearchOpen(true);
  };

  const [searchProject, setSearchProject] = useState(null);

  const handleSearchSelect = (type, item) => {
          if (type === 'profile') {
            openProfile(item.user_id);
            setSearchOpen(false);
          } else if (type === 'project') {
            setSearchProject(item);
            setSearchOpen(false);
            return;
          } else if (type === 'dailylog') {
            window.location.href = createPageUrl('DailyOps') + `?date=${item.date}`;
            setSearchOpen(false);
          } else if (type === 'note') {
            window.location.href = createPageUrl('Notes') + `?id=${item.id}`;
            setSearchOpen(false);
          } else if (type === 'meeting') {
            window.location.href = createPageUrl('Meetings') + `?id=${item.id}`;
            setSearchOpen(false);
          } else if (type === 'event') {
            window.location.href = createPageUrl('Events') + `?id=${item.id}`;
            setSearchOpen(false);
          } else if (type === 'mission') {
            window.location.href = createPageUrl('MissionDetail') + `?id=${item.id}`;
            setSearchOpen(false);
          } else if (type === 'listing') {
            window.location.href = createPageUrl('ListingDetail') + `?id=${item.id}`;
            setSearchOpen(false);
          } else if (type === 'circle') {
            window.location.href = createPageUrl('Circles') + `?id=${item.id}`;
            setSearchOpen(false);
          }
        };

  const handleNotificationAction = async (action, notif) => {
    if (action === 'markAllRead') {
      const unread = (notifications || []).filter(n => !n.is_read);
      await Promise.all(unread.map(n => base44.entities.Notification.update(n.id, { is_read: true })));
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } else if (action === 'clearAll') {
      const all = notifications || [];
      if (all.length === 0) return;

      // Immediately set cache to empty to update UI
      queryClient.setQueryData(['notifications'], []);

      try {
        // Delete all notifications in parallel
        await Promise.all(all.map(n => 
          base44.entities.Notification.delete(n.id).catch(err => {
            console.warn('Failed to delete notification:', n.id, err);
          })
        ));
      } catch (e) {
        console.error('Failed to clear notifications:', e);
      }
      // Force refetch after deletion
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } else if (action === 'click' && notif?.action_url) {
      window.location.href = notif.action_url;
    }
  };

  const handleCreate = async (type, data) => {
    if (type === 'message') {
      const me = currentUser;
      // resolve recipient (email or @handle)
      let recipientEmail = null;
      let recipientProfile = null;
      if (data.recipient?.includes('@') && !data.recipient.startsWith('@')) {
        recipientEmail = data.recipient.trim();
        const rp = await base44.entities.UserProfile.filter({ user_id: recipientEmail });
        recipientProfile = rp?.[0];
      } else {
        const handle = data.recipient?.replace(/^@/, '');
        const rp = await base44.entities.UserProfile.filter({ handle });
        recipientProfile = rp?.[0];
        recipientEmail = recipientProfile?.user_id;
      }
      if (!recipientEmail) return;
      const myProfiles = await base44.entities.UserProfile.filter({ user_id: me.email });
      const myProfile = myProfiles?.[0];
      await base44.entities.Message.create({
        conversation_id: [me.email, recipientEmail].sort().join('_'),
        from_user_id: me.email,
        to_user_id: recipientEmail,
        from_name: me.full_name,
        from_avatar: myProfile?.avatar_url,
        to_name: recipientProfile?.display_name,
        content: data.content || ''
      });
    } else if (type === 'event') {
      const me = currentUser;
      await base44.entities.Event.create({
        title: data.title,
        description: data.description || '',
        start_time: data.start_time,
        end_time: data.end_time || undefined,
        location: data.location || '',
        online_link: data.online_link || '',
        host_id: me.email,
        host_name: me.full_name,
        image_url: data.image_url || undefined,
        status: 'upcoming'
      });
    }
  };

  // Auth is handled by AuthContext in App.jsx — no need to redirect here.
  // If currentUser is null, AuthContext will handle the redirect to login.

  // Scroll to top on page change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentPageName]);

  // If authenticated and onboarding missing or not complete, force Onboarding
  // Otherwise, redirect to Command Deck if on a generic/home page
  // IMPORTANT: Only redirect ONCE using a ref to prevent loops
  const hasRedirected = React.useRef(false);
  useEffect(() => {
    if (tourPreview || hasRedirected.current) return;
    const obCompleteLS = typeof window !== 'undefined' && localStorage.getItem('onboardingComplete') === '1';
    if (!currentUser || currentPageName === 'Onboarding') return;

    // Still loading onboarding data — wait (unless localStorage says done)
    if ((onboardingRecords === undefined && !onboardingError) || (onboardingLoading && !onboardingError)) {
      if (obCompleteLS) {
        // Trust localStorage — redirect generic pages only
        const genericPages = ['Home', 'home', 'Landing', 'Welcome'];
        if (genericPages.includes(currentPageName)) {
          hasRedirected.current = true;
          window.location.href = createPageUrl('CommandDeck');
        }
      } else if (onboardingTimeout) {
        // Only redirect to onboarding from generic landing pages, not from deep pages
        const genericPages = ['Home', 'home', 'Landing', 'Welcome'];
        if (genericPages.includes(currentPageName)) {
          hasRedirected.current = true;
          window.location.href = createPageUrl('Onboarding');
        }
        // For non-generic pages, just let it render — don't redirect completed users to onboarding
      }
      return;
    }

    // Redirect to onboarding if not complete
    if (onboardingError && onboardingRecords === undefined) return;
    if (!onboarding || (onboarding.status !== 'complete' && onboarding.status !== 'skipped')) {
      if (obCompleteLS && !(profileReady && !profile)) return; // A saved browser flag cannot override a confirmed missing profile.
      hasRedirected.current = true;
      const returnTo = window.location.pathname + window.location.search;
      window.location.href = createPageUrl('Onboarding') + (isSharedCirclePost(returnTo) ? `?${new URLSearchParams({ returnTo })}` : '');
      return;
    }

    // Persist onboarding complete status
    try { localStorage.setItem('onboardingComplete', '1'); } catch {}

    // Redirect generic pages to Command Deck
    const genericPages = ['Home', 'home', 'Landing', 'Welcome'];
    if (genericPages.includes(currentPageName)) {
      hasRedirected.current = true;
      window.location.href = createPageUrl('CommandDeck');
      return;
    }
  }, [currentUser, onboardingRecords, onboardingLoading, onboardingError, onboarding, currentPageName, onboardingTimeout, profileReady, profile]);

  // If no user yet — still loading. App.jsx gates auth before rendering Layout,
  // so if we get here without a user, it's a brief loading state.
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600" />
      </div>
    );
  }

  // Onboarding check is NON-BLOCKING — render the page immediately.
  // The onboarding redirect useEffect handles navigation if needed.
  const onboardingCompleteFlag = typeof window !== 'undefined' && localStorage.getItem('onboardingComplete') === '1';
  const onboardingDone = ['complete', 'skipped'].includes(onboarding?.status);
  const showWelcomeOverview = onboardingDone && onboarding.welcome_overview_pending === true;
  const joinedAt = [currentUser.created_date, onboarding?.created_date, profile?.created_date].map(value => Date.parse(value)).find(Number.isFinite);
  const newMember = joinedAt !== undefined && Date.now() - joinedAt < 14 * 86400000;
  const courseReady = onboardingDone || (!onboarding && onboardingCompleteFlag && (
    (onboardingFetched && !onboardingError) || (newMember && (onboardingError || onboardingTimeout))
  ));

  const rankCode = profile?.rp_rank_code || 'seeker';

  return (
    <LiveActivity key={currentUser.id} user={currentUser} profile={profile} profileReady={profileReady} page={currentPageName} disabled={tourPreview}>
    <div className="relative min-h-screen bg-slate-50 [&[data-nav-resizing]_.nav-width-aware]:duration-0" data-bg-effect={bgEffect}
      data-nav-resizing={sidebarResizing ? '' : undefined} style={{ '--expanded-nav-width': `${sidebarWidth}px`, '--collapsed-nav-width': `${COLLAPSED_SIDEBAR_WIDTH}px` }}>
      {currentPageName !== 'G3Dex' && currentPageName !== 'GGGCrypto' && <CommandCanopy key={currentUser.id} user={currentUser} profile={profile} sidebarCollapsed={sidebarCollapsed} sidebarWidth={sidebarWidth} topbarCollapsed={topbarCollapsed} notifications={notifications} onSearch={query => { setCanopySearch(query || ''); setSearchOpen(true); }} onCreate={() => setQuickCreateOpen(true)} onToolbarControlChange={setCanopyControl} />}
      <LightThemeBackgroundRotator theme={theme} bgEffect={bgEffect} />
      <CanvasBackgrounds theme={theme} bgEffect={bgEffect} rankCode={rankCode} />
      <VideoBackgroundLayer currentPageName={currentPageName} theme={theme} />
      <SurfaceOpacityController />
      {/* Set data-bg-active on html for light theme canvas effects */}
      <LightBgActiveFlag theme={theme} bgEffect={bgEffect} />

      <style>{`
        :root {
          --font-sans: var(--font-body), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        
        body {
          font-family: var(--font-body);
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        
        h1, h2, h3, h4, h5, h6 {
          font-family: var(--font-heading);
        }
        
        /* SLIDER THUMB - visible in all dark themes */
        [data-theme='dark'] [role="slider"],
        html[data-theme='dark'] [role="slider"] {
          background-color: #ffffff !important;
          border-color: #10b981 !important;
          box-shadow: 0 0 8px rgba(16, 185, 129, 0.5) !important;
          min-height: auto !important;
          min-width: auto !important;
        }
        [data-theme='hacker'] [role="slider"],
        html[data-theme='hacker'] [role="slider"] {
          background-color: #00ff00 !important;
          border-color: #00ff00 !important;
          box-shadow: 0 0 8px rgba(0, 255, 0, 0.6) !important;
          min-height: auto !important;
          min-width: auto !important;
        }

        /* LIGHT THEME + BG EFFECT ACTIVE — make page bg dark for canvas */
        html[data-bg-active='true'] body {
          background-color: #050505 !important;
        }
        html[data-bg-active='true'] .min-h-screen,
        html[data-bg-active='true'] main {
          background: transparent !important;
          background-color: transparent !important;
          background-image: none !important;
        }
        html[data-bg-active='true'] main[data-page='CommandDeck'] {
          background-image: none !important;
        }
        /* Cards solid white so text stays readable on dark canvas bg */
        html[data-bg-active='true'] .rounded-xl:not(img):not([data-no-filter]),
        html[data-bg-active='true'] .rounded-lg:not(img):not([data-no-filter]),
        html[data-bg-active='true'] .rounded-2xl:not(img):not([data-no-filter]),
        html[data-bg-active='true'] [class*='Card']:not(img) {
          background-color: rgba(255, 255, 255, 0.92) !important;
          border-color: #e2e8f0 !important;
        }
        /* Force dark readable text when bg-active */
        html[data-bg-active='true'] p,
        html[data-bg-active='true'] span,
        html[data-bg-active='true'] div:not([data-sidebar]):not([data-sidebar] *),
        html[data-bg-active='true'] label,
        html[data-bg-active='true'] h1, html[data-bg-active='true'] h2,
        html[data-bg-active='true'] h3, html[data-bg-active='true'] h4,
        html[data-bg-active='true'] h5, html[data-bg-active='true'] h6,
        html[data-bg-active='true'] li, html[data-bg-active='true'] td,
        html[data-bg-active='true'] th, html[data-bg-active='true'] a:not([class*="bg-"]) {
          color: #1e293b !important;
        }
        html[data-bg-active='true'] input,
        html[data-bg-active='true'] textarea,
        html[data-bg-active='true'] select {
          color: #1e293b !important;
          background-color: #ffffff !important;
          border-color: #cbd5e1 !important;
        }
        html[data-bg-active='true'] input::placeholder,
        html[data-bg-active='true'] textarea::placeholder {
          color: #94a3b8 !important;
        }
        /* Colored buttons keep white text */
        html[data-bg-active='true'] .bg-violet-600, html[data-bg-active='true'] .bg-violet-600 *,
        html[data-bg-active='true'] .bg-purple-600, html[data-bg-active='true'] .bg-purple-600 *,
        html[data-bg-active='true'] .bg-emerald-600, html[data-bg-active='true'] .bg-emerald-600 *,
        html[data-bg-active='true'] .bg-blue-600, html[data-bg-active='true'] .bg-blue-600 *,
        html[data-bg-active='true'] .bg-red-600, html[data-bg-active='true'] .bg-red-600 *,
        html[data-bg-active='true'] .bg-slate-800, html[data-bg-active='true'] .bg-slate-800 *,
        html[data-bg-active='true'] .bg-slate-900, html[data-bg-active='true'] .bg-slate-900 * {
          color: #ffffff !important;
        }
        /* Dialogs/popups and profile drawers get solid white bg */
        html[data-bg-active='true'] [role="dialog"],
        html[data-bg-active='true'] [data-radix-dialog-content],
        html[data-bg-active='true'] #profile-drawer {
          background-color: #ffffff !important;
        }
        /* Messages input area stays visible and pinned */
        html[data-bg-active='true'] .sticky,
        html[data-bg-active='true'] [class*="sticky"] {
          background-color: rgba(255, 255, 255, 0.95) !important;
          position: sticky !important;
          z-index: 10 !important;
        }
        /* Gradient bgs transparent */
        html[data-bg-active='true'] [class*='bg-gradient-']:not(.mission-card *):not(.hero-gradient):not(.page-hero *) {
          background: transparent !important;
          background-image: none !important;
        }
        /* White/slate bgs transparent except cards and sidebar */
        html[data-bg-active='true'] [class*='bg-white']:not([data-sidebar]):not([data-sidebar] *):not(.rounded-xl):not(.rounded-lg):not(.rounded-2xl):not([class*='Card']),
        html[data-bg-active='true'] [class*='bg-slate-']:not([data-sidebar]):not([data-sidebar] *):not(.rounded-xl):not(.rounded-lg):not(.rounded-2xl):not([class*='Card']) {
          background-color: transparent !important;
        }

        /* Custom scrollbar */
        ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        
        ::-webkit-scrollbar-track {
          background: transparent;
        }
        
        ::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 3px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
        
        /* Smooth transitions */
        * {
          transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
        }
      `}</style>
      <style>{`
        /* Dark theme overrides - OBSIDIAN BLACK with NEON ACCENTS */
        [data-theme='dark'] {
          color-scheme: dark;
          --obsidian: #050505;
          --obsidian-light: #0a0a0a;
          --neon-green: #00ff88;
          --neon-teal: #00d4ff;
          --neon-purple: #a855f7;
          --text-primary: #ffffff;
          --text-secondary: #e0e0e0;
        }

        /* Matrix Rain Canvas Container */
        [data-theme='dark'] body {
          position: relative;
        }

        [data-theme='dark'] body::before {
          content: '';
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 0;
          background: 
            radial-gradient(ellipse at 20% 30%, rgba(0, 255, 136, 0.02) 0%, transparent 50%),
            radial-gradient(ellipse at 80% 70%, rgba(0, 212, 255, 0.02) 0%, transparent 50%);
        }

        /* Hide CSS matrix rain - using canvas instead */
        [data-theme='dark'] [data-bg-effect='matrix'] body::after,
        [data-theme='dark'][data-bg-effect='matrix'] body::after {
          display: none !important;
        }

        /* Hide matrix rain when off or starfield selected */
        [data-theme='dark'] [data-bg-effect='off'] body::after,
        [data-theme='dark'] [data-bg-effect='starfield'] body::after {
          display: none !important;
        }

        /* Dark theme backgrounds - transparent to show effects */
        [data-theme='dark'] body {
          background-color: var(--obsidian) !important;
        }
        [data-theme='dark'] .min-h-screen,
        [data-theme='dark'] main {
          background-color: transparent !important;
          color: #ffffff !important;
        }

        /* Allow Command Deck to show its background image */
        [data-theme='dark'] main[data-page='CommandDeck'].min-h-screen,
        [data-theme='dark'] main[data-page='CommandDeck'] {
          background-color: transparent !important;
        }

        /* Semi-transparent dark backgrounds to show effects through */
        [data-theme='dark'] [class*='bg-white']:not([data-toolbar-panel]):not([data-toolbar-panel] *),
        [data-theme='dark'] [class*='bg-gray-']:not([data-toolbar-panel]):not([data-toolbar-panel] *),
        [data-theme='dark'] [class*='bg-slate-']:not([data-toolbar-panel]):not([data-toolbar-panel] *) { 
          background-color: rgba(5, 5, 5, 0.75) !important; 
          color: #ffffff !important;
          border-color: rgba(0, 255, 136, 0.2) !important;
        }

        /* Ensure page backgrounds are transparent to show canvas effects */
        [data-theme='dark'] .min-h-screen,
        [data-theme='hacker'] .min-h-screen {
          background-color: transparent !important;
          background-image: none !important;
        }
        
        [data-theme='hacker'] body {
          background-color: #000 !important;
        }

        /* Specific overrides for gradient backgrounds - make transparent */
        [data-theme='dark'] [class*='bg-gradient-']:not(.mission-card *):not(.hero-gradient):not(main[data-page='CommandDeck'] *):not(.page-hero *) {
          background: transparent !important;
          background-image: none !important;
        }

        /* Page header titles - brighter in dark themes */
        [data-theme='dark'] h1,
        [data-theme='dark'] h2 {
          color: #ffffff !important;
          text-shadow: 0 0 8px rgba(0, 255, 136, 0.3);
        }
        [data-theme='hacker'] h1,
        [data-theme='hacker'] h2 {
          color: #00ff00 !important;
          text-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
        }

        /* Mission card image container should keep its gradient fallback */
        [data-theme='dark'] .mission-card [class*='bg-gradient-'] {
          background: linear-gradient(to br, #7c3aed, #9333ea) !important;
        }

        /* Fix any semi-transparent overlays */
        [data-theme='dark'] [class*='bg-white/'],
        [data-theme='dark'] [class*='bg-slate-50/'],
        [data-theme='dark'] [class*='bg-gray-50/'] {
          background-color: var(--obsidian) !important;
        }

        /* Neon borders with strong glow */
        [data-theme='dark'] [class*='border-slate-'],
        [data-theme='dark'] [class*='border-gray-'] { 
          border-color: rgba(0, 255, 136, 0.25) !important; 
        }

        /* HIGH CONTRAST text - white primary, neon secondary */
        [data-theme='dark'] [class*='text-slate-900'],
        [data-theme='dark'] [class*='text-gray-900'],
        [data-theme='dark'] [class*='text-blue-950'] { color: #ffffff !important; }
        [data-theme='dark'] [class*='text-slate-800'],
        [data-theme='dark'] [class*='text-gray-800'] { color: #f5f5f5 !important; }
        [data-theme='dark'] [class*='text-slate-700'],
        [data-theme='dark'] [class*='text-gray-700'] { color: #e8e8e8 !important; }
        [data-theme='dark'] [class*='text-slate-600'],
        [data-theme='dark'] [class*='text-gray-600'] { color: #d0d0d0 !important; }
        [data-theme='dark'] [class*='text-slate-500'],
        [data-theme='dark'] [class*='text-gray-500'],
        [data-theme='dark'] [class*='text-zinc-500'] { color: #b8b8b8 !important; }
        [data-theme='dark'] [class*='text-slate-400'],
        [data-theme='dark'] [class*='text-gray-400'] { color: #a0a0a0 !important; }
        [data-theme='dark'] [class*='text-slate-300'],
        [data-theme='dark'] [class*='text-gray-300'] { color: #8a8a8a !important; }

        /* Profile page specific - ensure high contrast on card content */
        [data-theme='dark'] main[data-page='Profile'] [class*='text-slate-'],
        [data-theme='dark'] main[data-page='Profile'] [class*='text-zinc-'],
        [data-theme='dark'] main[data-page='Profile'] p,
        [data-theme='dark'] main[data-page='Profile'] span,
        [data-theme='dark'] main[data-page='Profile'] div {
          color: #e8e8e8 !important;
        }

        /* CardTitle and headings always white */
        [data-theme='dark'] main[data-page='Profile'] h1,
        [data-theme='dark'] main[data-page='Profile'] h2,
        [data-theme='dark'] main[data-page='Profile'] h3,
        [data-theme='dark'] main[data-page='Profile'] h4,
        [data-theme='dark'] main[data-page='Profile'] [class*='CardTitle'],
        [data-theme='dark'] main[data-page='Profile'] [class*='font-bold'] {
          color: #ffffff !important;
        }

        /* Labels remain lighter */
        [data-theme='dark'] main[data-page='Profile'] label,
        [data-theme='dark'] main[data-page='Profile'] [class*='Label'] {
          color: #b8b8b8 !important;
        }

        /* Cards and containers - semi-transparent to show effects through */
        /* EXCLUDE images and toolbar from these styles */
        [data-theme='dark'] .rounded-xl:not(img):not([data-no-filter="true"]):not([data-toolbar-panel] *):not([data-toolbar-panel]), 
        [data-theme='dark'] .rounded-lg:not(img):not([data-no-filter="true"]):not([data-toolbar-panel] *):not([data-toolbar-panel]),
        [data-theme='dark'] .rounded-2xl:not(img):not([data-no-filter="true"]):not([data-toolbar-panel] *):not([data-toolbar-panel]),
        [data-theme='dark'] .rounded-md:not(img):not([data-no-filter="true"]):not([data-toolbar-panel] *):not([data-toolbar-panel]) {
          background-color: rgba(0, 0, 0, 0.75) !important;
          border: 1px solid rgba(0, 255, 136, 0.2) !important;
          box-shadow: 0 0 15px rgba(0, 255, 136, 0.05), inset 0 1px 0 rgba(0, 255, 136, 0.08) !important;
        }
        
        /* Trust gauge container - no box styling - HIGHEST SPECIFICITY */
        html[data-theme='dark'] [data-no-filter="true"],
        html[data-theme='dark'] [data-no-filter="true"] *,
        html[data-theme='dark'] div[data-no-filter="true"],
        html[data-theme='dark'] div[data-no-filter="true"] *,
        html[data-theme='hacker'] [data-no-filter="true"],
        html[data-theme='hacker'] [data-no-filter="true"] *,
        html[data-theme='hacker'] div[data-no-filter="true"],
        html[data-theme='hacker'] div[data-no-filter="true"] *,
        [data-theme='dark'] [data-no-filter="true"],
        [data-theme='dark'] [data-no-filter="true"] *,
        [data-theme='hacker'] [data-no-filter="true"],
        [data-theme='hacker'] [data-no-filter="true"] * {
          background: transparent !important;
          background-color: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
        
        /* Hacker theme - also exclude data-no-filter from square styling */
        [data-theme='hacker'] .rounded-xl:not(img):not([data-no-filter="true"]),
        [data-theme='hacker'] .rounded-lg:not(img):not([data-no-filter="true"]),
        [data-theme='hacker'] .rounded-2xl:not(img):not([data-no-filter="true"]),
        [data-theme='hacker'] .rounded-md:not(img):not([data-no-filter="true"]) {
          border-radius: 0 !important;
        }

        /* Profile page - ensure all card backgrounds and text are readable */
        [data-theme='dark'] main[data-page='Profile'] .bg-purple-100,
        [data-theme='dark'] main[data-page='Profile'] [class*='bg-purple-100'] {
          background-color: var(--obsidian) !important;
        }

        /* Intentions card - force high contrast */
        [data-theme='dark'] main[data-page='Profile'] [class*='CardContent'] p,
        [data-theme='dark'] main[data-page='Profile'] [class*='CardContent'] span {
          color: #e8e8e8 !important;
          font-weight: 500 !important;
        }

        /* Sidebar and nav - solid obsidian, no leakage */
        [data-theme='dark'] aside,
        [data-theme='dark'] nav,
        [data-theme='dark'] [class*='sidebar'],
        [data-theme='dark'] [data-sidebar] {
          background-color: var(--obsidian) !important;
          border-color: rgba(0, 255, 136, 0.2) !important;
        }

        /* Presence and Theme panels - enforce solid */
        [data-theme='dark'] [class*='panel']:not([data-toolbar-panel]):not([data-toolbar-panel] *),
        [data-theme='dark'] [class*='dropdown']:not([data-toolbar-panel] *),
        [data-theme='dark'] [class*='popover']:not([data-toolbar-panel] *) {
          background-color: var(--obsidian) !important;
          border-color: rgba(0, 255, 136, 0.25) !important;
        }

        /* Search bar and inputs - obsidian with neon border */
        [data-theme='dark'] input:not([data-toolbar-panel] *),
        [data-theme='dark'] textarea:not([data-toolbar-panel] *),
        [data-theme='dark'] select:not([data-toolbar-panel] *) {
          background-color: #0a0a0a !important;
          color: #ffffff !important;
          border-color: rgba(0, 255, 136, 0.3) !important;
          opacity: 1 !important;
        }
        [data-theme='dark'] select option {
          background-color: #0a0a0a !important;
          color: #ffffff !important;
        }
        [data-theme='dark'] input:focus,
        [data-theme='dark'] textarea:focus,
        [data-theme='dark'] select:focus {
          border-color: var(--neon-green) !important;
          box-shadow: 0 0 12px rgba(0, 255, 136, 0.4) !important;
          outline: none !important;
        }
        [data-theme='dark'] input::placeholder,
        [data-theme='dark'] textarea::placeholder {
          color: rgba(0, 212, 255, 0.5) !important;
        }

        /* Buttons - solid with neon glow on hover */
        [data-theme='dark'] button:not([data-toolbar-panel] *),
        [data-theme='dark'] [role="button"]:not([data-toolbar-panel] *) {
          background-color: var(--obsidian) !important;
          border-color: rgba(0, 255, 136, 0.25) !important;
        }
        [data-theme='dark'] button:not([data-toolbar-panel] *):hover,
        [data-theme='dark'] [role="button"]:not([data-toolbar-panel] *):hover {
          box-shadow: 0 0 18px rgba(0, 255, 136, 0.5) !important;
          border-color: var(--neon-green) !important;
        }

        /* Active/selected states - vibrant neon glow */
        [data-theme='dark'] [data-state="active"]:not([data-toolbar-panel] *),
        [data-theme='dark'] [aria-selected="true"]:not([data-toolbar-panel] *) {
          background-color: rgba(0, 255, 136, 0.1) !important;
          border-color: var(--neon-green) !important;
          box-shadow: 0 0 15px rgba(0, 255, 136, 0.4) !important;
          color: var(--neon-green) !important;
        }

        /* Tabs - solid with neon active state */
        [data-theme='dark'] [role="tablist"] {
          background-color: var(--obsidian) !important;
          border-color: rgba(0, 255, 136, 0.2) !important;
        }
        [data-theme='dark'] [role="tab"] {
          background-color: transparent !important;
          color: rgba(0, 212, 255, 0.8) !important;
        }
        [data-theme='dark'] [role="tab"][data-state="active"] {
          background-color: rgba(0, 255, 136, 0.15) !important;
          color: var(--neon-green) !important;
          border-color: var(--neon-green) !important;
          box-shadow: 0 0 12px rgba(0, 255, 136, 0.3) !important;
        }

        /* Modals and dialogs - solid obsidian */
        [data-theme='dark'] [role="dialog"],
        [data-theme='dark'] [data-radix-popper-content-wrapper] > * {
          background-color: #050505 !important;
          border: 1px solid rgba(0, 255, 136, 0.25) !important;
          box-shadow: 0 0 40px rgba(0, 255, 136, 0.15), 0 0 80px rgba(0, 212, 255, 0.08) !important;
          opacity: 1 !important;
        }

        /* Hacker theme dialogs - pure black solid */
        [data-theme='hacker'] [role="dialog"],
        [data-theme='hacker'] [data-radix-popper-content-wrapper] > *,
        [data-theme='hacker'] [data-radix-dialog-content] {
          background-color: #000000 !important;
          border: 1px solid #00ff00 !important;
          box-shadow: 0 0 40px rgba(0, 255, 0, 0.3) !important;
          opacity: 1 !important;
        }
        [data-theme='hacker'] [role="dialog"] *,
        [data-theme='hacker'] [data-radix-dialog-content] * {
          background-color: transparent !important;
        }
        [data-theme='hacker'] [role="dialog"] > div,
        [data-theme='hacker'] [data-radix-dialog-content] > div {
          background-color: #000000 !important;
        }

        /* Empty state containers - solid obsidian */
        [data-theme='dark'] [class*='empty']:not([data-toolbar-panel] *),
        [data-theme='dark'] [class*='placeholder']:not([data-toolbar-panel] *) {
          background-color: var(--obsidian) !important;
        }

        /* Scrollbar neon style */
        [data-theme='dark'] ::-webkit-scrollbar {
          background-color: var(--obsidian) !important;
          width: 8px;
        }
        [data-theme='dark'] ::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, var(--neon-green), var(--neon-teal)) !important;
          border-radius: 4px;
        }
        [data-theme='dark'] ::-webkit-scrollbar-thumb:hover {
          box-shadow: 0 0 12px var(--neon-green) !important;
        }

        /* Command Deck neon accent */
        [data-theme='dark'] main[data-page='CommandDeck'] { 
          --gold: var(--neon-green);
          background-color: transparent !important;
        }
        [data-theme='dark'] main[data-page='CommandDeck'] [class*='text-slate-900'],
        [data-theme='dark'] main[data-page='CommandDeck'] [class*='text-slate-800'],
        [data-theme='dark'] main[data-page='CommandDeck'] [class*='text-slate-700'] {
          color: var(--neon-green) !important;
          text-shadow: 0 0 10px rgba(0, 255, 136, 0.3);
        }
        [data-theme='dark'] main[data-page='CommandDeck'] [class*='text-violet-950'],
        [data-theme='dark'] main[data-page='CommandDeck'] [class*='text-violet-900'],
        [data-theme='dark'] main[data-page='CommandDeck'] [class*='text-violet-800'],
        [data-theme='dark'] main[data-page='CommandDeck'] [class*='text-violet-700'],
        [data-theme='dark'] main[data-page='CommandDeck'] [class*='text-violet-600'] {
          color: var(--neon-purple) !important;
          text-shadow: 0 0 8px rgba(168, 85, 247, 0.4);
        }

        /* Ensure Avatar dashboard stats stay readable */
        [data-theme='dark'] main[data-page='CommandDeck'] [data-cmd-stats],
        [data-theme='dark'] main[data-page='CommandDeck'] [data-cmd-stats] * {
          color: var(--obsidian) !important;
        }

        /* Dark mode: Stat numbers neon */
        [data-theme='dark'] main[data-page='CommandDeck'] [data-stats-bar] .stat-number {
          color: var(--neon-teal) !important;
          text-shadow: 0 0 8px rgba(0, 212, 255, 0.5);
        }

        /* SidePanel control buttons - neon style */
        [data-theme='dark'] [data-ggg-controls] {
          background-color: var(--obsidian) !important;
          border-color: rgba(0, 255, 136, 0.2) !important;
        }
        [data-theme='dark'] [data-ggg-controls] .btn-ctrl {
          background-color: var(--obsidian) !important;
          color: var(--neon-green) !important;
          border-color: rgba(0, 255, 136, 0.3) !important;
        }
        [data-theme='dark'] [data-ggg-controls] .btn-ctrl:hover {
          background-color: rgba(0, 255, 136, 0.1) !important;
          box-shadow: 0 0 12px rgba(0, 255, 136, 0.3) !important;
        }

        /* Badges and pills - neon glow */
        [data-theme='dark'] [class*='badge']:not([data-toolbar-panel] *),
        [data-theme='dark'] .badge:not([data-toolbar-panel] *) {
          background-color: var(--obsidian) !important;
          border: 1px solid rgba(0, 255, 136, 0.3) !important;
          box-shadow: 0 0 8px rgba(0, 255, 136, 0.2) !important;
        }

        /* Icons - neon glow - but NOT inside images or toolbar */
        [data-theme='dark'] svg:not(.listing-image svg):not([data-toolbar-panel] *) {
          filter: drop-shadow(0 0 3px rgba(0, 255, 136, 0.4));
        }

        /* Ensure listing images are never filtered */
        [data-theme='dark'] img.listing-image,
        [data-theme='dark'] .listing-image {
          filter: none !important;
          -webkit-filter: none !important;
          opacity: 1 !important;
        }

        /* Hover effects with neon glow */
        [data-theme='dark'] [class*='hover\\:bg-']:not([data-toolbar-panel] *):hover {
          box-shadow: 0 0 18px rgba(0, 255, 136, 0.25) !important;
        }

        /* Fix violet/purple backgrounds to obsidian */
        [data-theme='dark'] [class*='bg-violet-']:not([data-toolbar-panel] *),
        [data-theme='dark'] [class*='bg-purple-']:not([data-toolbar-panel] *) {
          background-color: rgba(0, 255, 136, 0.1) !important;
          border-color: var(--neon-green) !important;
        }

        /* Profile Menu - solid obsidian with neon glow and glitch slide effect */
        [data-theme='dark'] [data-radix-menu-content],
        [data-theme='dark'] [role="menu"] {
          background-color: #050505 !important;
          border: 1px solid var(--neon-green) !important;
          box-shadow: 0 0 25px rgba(0, 255, 136, 0.4), 0 0 50px rgba(0, 255, 136, 0.15) !important;
          z-index: 9999 !important;
        }

        [data-theme='dark'] [data-radix-menu-content] [role="menuitem"],
        [data-theme='dark'] [role="menu"] [role="menuitem"] {
          color: #ffffff !important;
          background-color: transparent !important;
        }

        [data-theme='dark'] [data-radix-menu-content] [role="menuitem"]:hover,
        [data-theme='dark'] [data-radix-menu-content] [role="menuitem"]:focus,
        [data-theme='dark'] [role="menu"] [role="menuitem"]:hover {
          background-color: rgba(0, 255, 136, 0.15) !important;
          color: var(--neon-green) !important;
          box-shadow: inset 0 0 10px rgba(0, 255, 136, 0.2) !important;
        }

        [data-theme='dark'] [data-radix-menu-content] [role="separator"],
        [data-theme='dark'] [role="menu"] [role="separator"] {
          background-color: rgba(0, 255, 136, 0.3) !important;
        }

        /* Glitch transition animation for menus */
        @keyframes glitchSlideIn {
          0% { 
            opacity: 0; 
            transform: translateX(20px) skewX(-2deg);
            filter: blur(2px);
          }
          30% { 
            opacity: 0.7; 
            transform: translateX(-5px) skewX(1deg);
            filter: blur(0);
          }
          60% { 
            transform: translateX(3px) skewX(-0.5deg);
          }
          100% { 
            opacity: 1; 
            transform: translateX(0) skewX(0);
          }
        }

        [data-theme='dark'] [data-radix-menu-content][data-state="open"],
        [data-theme='dark'] [role="menu"][data-state="open"] {
          animation: glitchSlideIn 0.25s ease-out forwards !important;
        }

        /* Side Panel Handle - ALL themes - FORCE 32px height */
        [data-side-panel-handle] {
          height: 32px !important;
          min-height: 32px !important;
          max-height: 32px !important;
        }
        [data-side-panel-handle] > div {
          height: 32px !important;
        }
        [data-theme='dark'] [data-side-panel-handle] > div,
        [data-theme='hacker'] [data-side-panel-handle] > div {
          background: #050505 !important;
          background-image: none !important;
          border: 1px solid var(--neon-green, #00ff88) !important;
          border-right: none !important;
          box-shadow: 0 0 15px rgba(0, 255, 136, 0.3), inset 0 0 20px rgba(0, 255, 136, 0.05) !important;
        }

        [data-theme='dark'] [data-side-panel-handle]:hover > div,
        [data-theme='hacker'] [data-side-panel-handle]:hover > div {
          box-shadow: 0 0 25px rgba(0, 255, 136, 0.5), inset 0 0 30px rgba(0, 255, 136, 0.1) !important;
        }

        [data-theme='dark'] [data-side-panel-handle] .dot-glow,
        [data-theme='hacker'] [data-side-panel-handle] .dot-glow {
          background-color: rgba(0, 255, 136, 0.5) !important;
          box-shadow: 0 0 6px rgba(0, 255, 136, 0.8);
        }

        [data-theme='dark'] [data-side-panel-handle]:hover .dot-glow,
        [data-theme='hacker'] [data-side-panel-handle]:hover .dot-glow {
          background-color: var(--neon-green, #00ff88) !important;
          box-shadow: 0 0 10px var(--neon-green, #00ff88);
        }

        [data-theme='dark'] [data-side-panel-handle] .icon-glow,
        [data-theme='hacker'] [data-side-panel-handle] .icon-glow {
          color: rgba(0, 255, 136, 0.7) !important;
          filter: drop-shadow(0 0 4px rgba(0, 255, 136, 0.6));
        }

        [data-theme='dark'] [data-side-panel-handle]:hover .icon-glow,
        [data-theme='hacker'] [data-side-panel-handle]:hover .icon-glow {
          color: var(--neon-green, #00ff88) !important;
          filter: drop-shadow(0 0 8px var(--neon-green, #00ff88));
        }

        /* Hacker theme handle - pure green on black */
        [data-theme='hacker'] [data-side-panel-handle] > div {
          border-color: #00ff00 !important;
          box-shadow: 0 0 15px rgba(0, 255, 0, 0.4), inset 0 0 20px rgba(0, 255, 0, 0.08) !important;
        }

        [data-theme='hacker'] [data-side-panel-handle] .dot-glow {
          background-color: rgba(0, 255, 0, 0.5) !important;
          box-shadow: 0 0 6px rgba(0, 255, 0, 0.8);
        }

        [data-theme='hacker'] [data-side-panel-handle] .icon-glow {
          color: rgba(0, 255, 0, 0.7) !important;
          filter: drop-shadow(0 0 4px rgba(0, 255, 0, 0.6));
        }

        /* ============================================
           MISSION CARD - Dark/Hacker Theme Styling
           ============================================ */

        /* Mission card container */
        [data-theme='dark'] .mission-card,
        [data-theme='hacker'] .mission-card {
          background-color: #050505 !important;
          border: 1px solid rgba(0, 255, 136, 0.3) !important;
          box-shadow: 0 0 20px rgba(0, 255, 136, 0.1) !important;
        }

        [data-theme='hacker'] .mission-card {
          border-color: #00ff00 !important;
          box-shadow: 0 0 20px rgba(0, 255, 0, 0.15) !important;
        }

        /* Mission title - monospace terminal font */
        [data-theme='dark'] .mission-title,
        [data-theme='hacker'] .mission-title {
          color: #ffffff !important;
          font-family: 'Courier New', Consolas, monospace !important;
          text-shadow: 0 0 8px rgba(0, 255, 136, 0.4);
          letter-spacing: 0.5px;
        }

        [data-theme='hacker'] .mission-title {
          color: #00ff00 !important;
          text-shadow: 0 0 10px rgba(0, 255, 0, 0.6);
        }

        /* Mission description - high contrast */
        [data-theme='dark'] .mission-description,
        [data-theme='hacker'] .mission-description {
          color: rgba(0, 212, 255, 0.9) !important;
          font-family: 'Courier New', Consolas, monospace !important;
        }

        [data-theme='hacker'] .mission-description {
          color: rgba(0, 255, 0, 0.8) !important;
        }

        /* Mission meta text (time, participants) */
        [data-theme='dark'] .mission-meta-text,
        [data-theme='hacker'] .mission-meta-text {
          color: rgba(0, 255, 136, 0.8) !important;
        }

        [data-theme='hacker'] .mission-meta-text {
          color: rgba(0, 255, 0, 0.8) !important;
        }

        [data-theme='dark'] .mission-icon,
        [data-theme='hacker'] .mission-icon {
          color: var(--neon-green, #00ff88) !important;
          filter: drop-shadow(0 0 4px rgba(0, 255, 136, 0.5));
        }

        [data-theme='hacker'] .mission-icon {
          color: #00ff00 !important;
          filter: drop-shadow(0 0 4px rgba(0, 255, 0, 0.6));
        }

        /* Mission type badge */
        [data-theme='dark'] .mission-type-badge,
        [data-theme='hacker'] .mission-type-badge {
          background-color: rgba(0, 255, 136, 0.2) !important;
          color: var(--neon-green, #00ff88) !important;
          border: 1px solid var(--neon-green, #00ff88) !important;
          font-family: 'Courier New', Consolas, monospace !important;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        [data-theme='hacker'] .mission-type-badge {
          background-color: rgba(0, 255, 0, 0.15) !important;
          color: #00ff00 !important;
          border-color: #00ff00 !important;
        }

        /* Rewards section */
        [data-theme='dark'] .mission-rewards,
        [data-theme='hacker'] .mission-rewards {
          background: linear-gradient(135deg, rgba(0, 255, 136, 0.1), rgba(0, 212, 255, 0.05)) !important;
          border: 1px solid rgba(0, 255, 136, 0.3) !important;
        }

        [data-theme='hacker'] .mission-rewards {
          background: linear-gradient(135deg, rgba(0, 255, 0, 0.1), rgba(0, 200, 0, 0.05)) !important;
          border-color: rgba(0, 255, 0, 0.4) !important;
        }

        /* Reward label */
        [data-theme='dark'] .reward-label,
        [data-theme='hacker'] .reward-label {
          color: var(--neon-green, #00ff88) !important;
          font-family: 'Courier New', Consolas, monospace !important;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        [data-theme='hacker'] .reward-label {
          color: #00ff00 !important;
        }

        /* Reward amounts with neon glow */
        [data-theme='dark'] .reward-amount,
        [data-theme='hacker'] .reward-amount {
          color: #ffffff !important;
          font-family: 'Courier New', Consolas, monospace !important;
          text-shadow: 0 0 10px rgba(0, 255, 136, 0.6), 0 0 20px rgba(0, 255, 136, 0.3);
          animation: rewardPulse 2s ease-in-out infinite;
        }

        [data-theme='hacker'] .reward-amount {
          color: #00ff00 !important;
          text-shadow: 0 0 10px rgba(0, 255, 0, 0.8), 0 0 20px rgba(0, 255, 0, 0.4);
        }

        @keyframes rewardPulse {
          0%, 100% { text-shadow: 0 0 10px rgba(0, 255, 136, 0.6), 0 0 20px rgba(0, 255, 136, 0.3); }
          50% { text-shadow: 0 0 15px rgba(0, 255, 136, 0.9), 0 0 30px rgba(0, 255, 136, 0.5); }
        }

        [data-theme='hacker'] .reward-amount {
          animation-name: rewardPulseHacker;
        }

        @keyframes rewardPulseHacker {
          0%, 100% { text-shadow: 0 0 10px rgba(0, 255, 0, 0.8), 0 0 20px rgba(0, 255, 0, 0.4); }
          50% { text-shadow: 0 0 15px rgba(0, 255, 0, 1), 0 0 30px rgba(0, 255, 0, 0.6); }
        }

        /* Reward icon glow */
        [data-theme='dark'] .reward-icon,
        [data-theme='hacker'] .reward-icon {
          color: var(--neon-green, #00ff88) !important;
          filter: drop-shadow(0 0 6px rgba(0, 255, 136, 0.8));
        }

        [data-theme='hacker'] .reward-icon {
          color: #00ff00 !important;
          filter: drop-shadow(0 0 6px rgba(0, 255, 0, 0.9));
        }

        /* Progress bar in mission cards */
        [data-theme='dark'] .mission-card [role="progressbar"],
        [data-theme='hacker'] .mission-card [role="progressbar"] {
          background-color: rgba(0, 255, 136, 0.2) !important;
        }

        [data-theme='dark'] .mission-card [role="progressbar"] > div,
        [data-theme='hacker'] .mission-card [role="progressbar"] > div {
          background-color: var(--neon-green, #00ff88) !important;
          box-shadow: 0 0 8px rgba(0, 255, 136, 0.6);
        }

        [data-theme='hacker'] .mission-card [role="progressbar"] {
          background-color: rgba(0, 255, 0, 0.2) !important;
        }

        [data-theme='hacker'] .mission-card [role="progressbar"] > div {
          background-color: #00ff00 !important;
          box-shadow: 0 0 8px rgba(0, 255, 0, 0.8);
        }
        `}</style>
      <style>{`
        /* Light theme background for Command Deck */
        [data-theme='light'] main[data-page='CommandDeck'] {
          background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/ccd2173e5_universal_upscale_0_cd3894c1-6a97-4a04-8d63-916963fb681c_0.jpg');
          background-size: cover;
          background-position: center;
          background-attachment: fixed;
        }

        /* Dark theme background for Command Deck - transparent to show canvas effects */
        [data-theme='dark'] main[data-page='CommandDeck'] {
          background-image: none !important;
          background-color: transparent !important;
        }

        /* Hacker theme background for Command Deck - transparent to show canvas effects */
        [data-theme='hacker'] main[data-page='CommandDeck'] {
          background-color: transparent !important;
          background-image: none !important;
        }

        /* Prevent white flash during theme transitions - apply to NON-CommandDeck pages */
        [data-theme='dark'] main:not([data-page='CommandDeck']) {
                    background-color: transparent !important;
                    background-image: none !important;
                    transition: none !important;
                  }
                  /* Override for pages with hero images */
                  [data-theme='dark'] main[data-page='Teams'],
                    [data-theme='dark'] main[data-page='Matches'],
                    [data-theme='dark'] main[data-page='Meetings'],
                    [data-theme='dark'] main[data-page='Gamification'],
                    [data-theme='dark'] main[data-page='Projects'] {
                      background-color: transparent !important;
                    }
                  [data-theme='hacker'] main:not([data-page='CommandDeck']) {
                    background-color: transparent !important;
                    background-image: none !important;
                    transition: none !important;
                  }
                  /* Override for pages with hero images */
                  [data-theme='hacker'] main[data-page='Teams'],
                    [data-theme='hacker'] main[data-page='Matches'],
                    [data-theme='hacker'] main[data-page='Meetings'],
                    [data-theme='hacker'] main[data-page='Gamification'],
                    [data-theme='hacker'] main[data-page='Projects'] {
                      background-color: transparent !important;
                    }

                  /* Hero section sizing */
                  .page-hero {
                    height: 384px;
                  }
                  @media (min-width: 768px) {
                    .page-hero {
                      height: 432px;
                    }
                  }
                  [data-theme='dark'] .page-hero {
                    padding-top: 0 !important;
                  }
                  [data-theme='hacker'] .page-hero {
                    height: 480px !important;
                    min-height: 480px !important;
                    max-height: 480px !important;
                    padding-top: 0 !important;
                    margin-top: -64px !important;
                  }
                  [data-theme='dark'] .page-hero h1 {
                                  padding-top: 0 !important;
                                  margin-top: 0 !important;
                                }
                                [data-theme='hacker'] .page-hero h1 {
                                  padding-top: 0 !important;
                                  margin-top: 0 !important;
                                }
                                [data-theme='dark'] .page-hero .hero-content {
                                  padding-top: 30px !important;
                                  margin-top: 0 !important;
                                }
                                [data-theme='hacker'] .page-hero .hero-content {
                                  padding-top: 80px !important;
                                  margin-top: 0 !important;
                                }

        /* Command Deck transparent in dark mode to show canvas effects */
        [data-theme='dark'] main[data-page='CommandDeck'] {
          background-color: transparent !important;
          background-image: none !important;
        }

        /* Avatar card background - light mode uses gold shield, dark mode solid obsidian */
        [data-theme='light'] [data-avatar-card] [data-avatar-bg] {
          display: block;
          background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/f95689693_Screenshot2026-01-04192526.png') !important;
        }
        [data-theme='light'] [data-avatar-card] [data-avatar-overlay] {
          background: transparent;
        }
        [data-theme='dark'] [data-avatar-card] {
          background-color: #050505 !important;
          border: 1px solid rgba(0, 255, 136, 0.2) !important;
          box-shadow: 0 0 30px rgba(0, 255, 136, 0.08), inset 0 0 60px rgba(0, 212, 255, 0.03) !important;
        }
        [data-theme='dark'] [data-avatar-card] [data-avatar-bg] {
          display: none;
        }
        [data-theme='dark'] [data-avatar-card] [data-avatar-overlay] {
          background: transparent;
        }

        `}</style>
        <style>{`
          :root { --custom-primary: #6366F1; --custom-accent: #A5B4FC; }
          [data-theme='custom'] .min-h-screen {
            background: linear-gradient(180deg, color-mix(in srgb, var(--custom-primary) 12%, white), color-mix(in srgb, var(--custom-accent) 12%, white));
          }

          /* Hacker theme - Complete green on black, no white anywhere */
          [data-theme='hacker'] *:not([data-toolbar-panel]):not([data-toolbar-panel] *), [data-theme='hacker'] *:not([data-toolbar-panel]):not([data-toolbar-panel] *)::before, [data-theme='hacker'] *:not([data-toolbar-panel]):not([data-toolbar-panel] *)::after {
            border-color: #00ff00 !important;
          }
          [data-theme='hacker'] body {
            background-color: #000 !important;
          }
          [data-theme='hacker'] .min-h-screen, [data-theme='hacker'] main {
            background: transparent !important;
            background-color: transparent !important;
            background-image: none !important;
            color: #00ff00 !important;
          }
          [data-theme='hacker'] [class*='bg-gradient-'],
          [data-theme='hacker'] [class*='from-slate-'],
          [data-theme='hacker'] [class*='via-'],
          [data-theme='hacker'] [class*='to-slate-'],
          [data-theme='hacker'] [class*='to-violet-'] {
            background: transparent !important;
            background-color: transparent !important;
            background-image: none !important;
          }
          [data-theme='hacker'] aside:not([data-toolbar-panel] *), [data-theme='hacker'] header:not([data-toolbar-panel] *), [data-theme='hacker'] footer:not([data-toolbar-panel] *), [data-theme='hacker'] nav:not([data-toolbar-panel] *) {
            background-color: rgba(0, 0, 0, 0.9) !important;
            background-image: none !important;
            color: #00ff00 !important;
          }
          [data-theme='hacker'] div:not([data-toolbar-panel]):not([data-toolbar-panel] *), [data-theme='hacker'] section:not([data-toolbar-panel] *) {
            background-color: transparent !important;
            background-image: none !important;
            color: #00ff00 !important;
          }
          [data-theme='hacker'] h1:not([data-toolbar-panel] *), [data-theme='hacker'] h2:not([data-toolbar-panel] *), [data-theme='hacker'] h3:not([data-toolbar-panel] *), [data-theme='hacker'] h4:not([data-toolbar-panel] *), [data-theme='hacker'] h5:not([data-toolbar-panel] *), [data-theme='hacker'] h6:not([data-toolbar-panel] *), [data-theme='hacker'] p:not([data-toolbar-panel] *), [data-theme='hacker'] span:not([data-toolbar-panel] *), [data-theme='hacker'] a:not([data-toolbar-panel] *), [data-theme='hacker'] li:not([data-toolbar-panel] *), [data-theme='hacker'] label:not([data-toolbar-panel] *) {
            color: #00ff00 !important;
          }
          [data-theme='hacker'] [class*='bg-']:not(canvas):not([data-toolbar-panel]):not([data-toolbar-panel] *) { background-color: transparent !important; }
          [data-theme='hacker'] .rounded-xl:not(img):not([data-no-filter="true"]):not([data-toolbar-panel] *):not([data-toolbar-panel]),
          [data-theme='hacker'] .rounded-lg:not(img):not([data-no-filter="true"]):not([data-toolbar-panel] *):not([data-toolbar-panel]),
          [data-theme='hacker'] .rounded-2xl:not(img):not([data-no-filter="true"]):not([data-toolbar-panel] *):not([data-toolbar-panel]),
          [data-theme='hacker'] [class*='Card']:not(img):not([data-toolbar-panel] *) {
            background-color: rgba(0, 0, 0, 0.85) !important;
          }
          [data-theme='hacker'] [class*='text-']:not([data-toolbar-panel] *) { color: #00ff00 !important; }
          [data-theme='hacker'] button:not([data-toolbar-panel] *), [data-theme='hacker'] [role="button"]:not([data-toolbar-panel] *) {
            background-color: #000 !important;
            color: #00ff00 !important;
            border: 1px solid #00ff00 !important;
          }
          [data-theme='hacker'] button:not([data-toolbar-panel] *):hover, [data-theme='hacker'] [role="button"]:not([data-toolbar-panel] *):hover {
            background-color: #001a00 !important;
            box-shadow: 0 0 10px #00ff00 !important;
          }
          [data-theme='hacker'] input:not([data-toolbar-panel] *), [data-theme='hacker'] textarea:not([data-toolbar-panel] *), [data-theme='hacker'] select:not([data-toolbar-panel] *) {
            background-color: #000000 !important;
            color: #00ff00 !important;
            border: 1px solid #00ff00 !important;
            opacity: 1 !important;
          }
          [data-theme='hacker'] select option:not([data-toolbar-panel] *) {
            background-color: #000000 !important;
            color: #00ff00 !important;
          }
          [data-theme='hacker'] input:not([data-toolbar-panel] *)::placeholder, [data-theme='hacker'] textarea:not([data-toolbar-panel] *)::placeholder {
            color: #006600 !important;
          }
          [data-theme='hacker'] [role="dialog"],
          [data-theme='hacker'] [data-radix-dialog-content],
          [data-theme='hacker'] [data-radix-popper-content-wrapper] > div {
            background-color: #000000 !important;
            color: #00ff00 !important;
            border-color: #00ff00 !important;
          }
          [data-theme='hacker'] [role="dialog"] > div,
          [data-theme='hacker'] [data-radix-dialog-content] > div {
            background-color: #000000 !important;
          }
          /* Dialog content wrapper - solid black */
          html[data-theme='hacker'] [role="dialog"],
          html[data-theme='hacker'] [data-radix-dialog-content] {
            background-color: #000000 !important;
            border: 1px solid #00ff00 !important;
            box-shadow: 0 0 40px rgba(0, 255, 0, 0.4) !important;
          }
          [data-theme='hacker'] svg:not([data-toolbar-panel] *) { color: #00ff00 !important; stroke: #00ff00 !important; }
          [data-theme='hacker'] svg:not([data-toolbar-panel] *) path, [data-theme='hacker'] svg:not([data-toolbar-panel] *) circle, [data-theme='hacker'] svg:not([data-toolbar-panel] *) rect, [data-theme='hacker'] svg:not([data-toolbar-panel] *) line { stroke: #00ff00 !important; fill: none !important; }
          [data-theme='hacker'] svg[fill] path { fill: #00ff00 !important; }
          [data-theme='hacker'] ::-webkit-scrollbar { background-color: #000 !important; }
          [data-theme='hacker'] ::-webkit-scrollbar-thumb { background-color: #00ff00 !important; }
          [data-theme='hacker'] a:not([data-toolbar-panel] *):hover { text-shadow: 0 0 5px #00ff00 !important; }
          [data-theme='hacker'] [class*='shadow']:not([data-toolbar-panel]):not([data-toolbar-panel] *) { box-shadow: 0 0 8px #00ff00 !important; }

          /* Remove border from gauge/control panel image in hacker mode */
          [data-theme='hacker'] img[alt="Command Deck"],
          [data-theme='dark'] img[alt="Command Deck"] {
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
          }
          [data-theme='hacker'] img[alt="Command Deck"] + *,
          [data-theme='hacker'] img[alt="Command Deck"]:not([class*='border']),
          [data-theme='dark'] img[alt="Command Deck"]:not([class*='border']) {
            border: none !important;
          }

          /* Hacker theme - square edges on cards but preserve circular elements and toolbar */
          html[data-theme='hacker'] .rounded-xl:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          html[data-theme='hacker'] .rounded-lg:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          html[data-theme='hacker'] .rounded-2xl:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          html[data-theme='hacker'] .rounded-md:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          html[data-theme='hacker'] .rounded-3xl:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          [data-theme='hacker'] .rounded-xl:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          [data-theme='hacker'] .rounded-lg:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          [data-theme='hacker'] .rounded-2xl:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          [data-theme='hacker'] .rounded-md:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *),
          [data-theme='hacker'] .rounded-3xl:not(img):not([data-keep-round]):not([data-toolbar-panel]):not([data-toolbar-panel] *) {
            border-radius: 0 !important;
          }
          /* Keep circular images round in hacker mode */
          [data-theme='hacker'] img.object-contain,
          [data-theme='hacker'] [data-keep-round] {
            border-radius: inherit !important;
          }

          /* Hacker theme - Force ALL buttons to be green on black, no exceptions */
          [data-theme='hacker'] [class*='bg-violet-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='bg-purple-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='bg-pink-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='bg-rose-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='bg-fuchsia-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='bg-gradient-']:not([data-toolbar-panel] *) {
            background: #000 !important;
            background-color: #000 !important;
            background-image: none !important;
            border-color: #00ff00 !important;
          }
          [data-theme='hacker'] [class*='text-violet-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='text-purple-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='text-pink-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='text-rose-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='text-fuchsia-']:not([data-toolbar-panel] *) {
            color: #00ff00 !important;
          }
          [data-theme='hacker'] [class*='from-violet-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='from-purple-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='from-pink-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='to-violet-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='to-purple-']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='to-pink-']:not([data-toolbar-panel] *) {
            background: #000 !important;
            background-image: none !important;
          }
          [data-theme='hacker'] [data-avatar-card], [data-theme='hacker'] [data-avatar-card] * { background-color: #000 !important; color: #00ff00 !important; }
          [data-theme='hacker'] [data-avatar-card] [data-avatar-bg] { display: none !important; }
          [data-theme='hacker'] [data-avatar-card] [data-avatar-overlay] { background: #000 !important; backdrop-filter: none !important; }
          
          /* HERO IMAGES - NEVER FILTER for dark theme only */
          [data-theme='dark'] img.hero-image,
          [data-theme='dark'] .hero-image,
          [data-theme='dark'] img[data-no-filter="true"],
          [data-theme='dark'] img[data-no-filter],
          html[data-theme='dark'] img.hero-image,
          html[data-theme='dark'] img[data-no-filter="true"] { 
            filter: none !important; 
            -webkit-filter: none !important;
            opacity: 1 !important; 
            display: block !important;
            visibility: visible !important;
            mix-blend-mode: normal !important;
          }

          /* HACKER THEME - ALL images get green monochrome filter - NO EXCEPTIONS */
          [data-theme='hacker'] img,
          html[data-theme='hacker'] img { 
            filter: grayscale(100%) brightness(0.8) sepia(100%) hue-rotate(70deg) saturate(500%) !important; 
            -webkit-filter: grayscale(100%) brightness(0.8) sepia(100%) hue-rotate(70deg) saturate(500%) !important;
          }

          /* Dark theme - preserve original colors for specific images */
          [data-theme='dark'] .mission-card img,
          [data-theme='dark'] .mission-image,
          [data-theme='dark'] img[data-no-filter],
          [data-theme='dark'] [data-no-filter="true"],
          [data-theme='dark'] .rank-badge-img,
          [data-theme='dark'] img[data-no-filter="true"] { 
            filter: none !important; 
          }

          /* HACKER THEME - covered by universal img rule above */

          /* DARK/LIGHT THEME - Gauge images preserve original colors */
          html[data-theme='dark'] img[alt="Trust Gauge"],
          [data-theme='dark'] img[alt="Trust Gauge"],
          html[data-theme='dark'] img.gauge-image,
          [data-theme='dark'] img.gauge-image,
          html[data-theme='light'] img.gauge-image,
          [data-theme='light'] img.gauge-image {
            filter: none !important;
            -webkit-filter: none !important;
            opacity: 1 !important;
            display: block !important;
            visibility: visible !important;
            mix-blend-mode: normal !important;
          }

          /* Hacker theme - brighter text, no fading */
          [data-theme='hacker'] h1:not([data-toolbar-panel] *), [data-theme='hacker'] h2:not([data-toolbar-panel] *), [data-theme='hacker'] h3:not([data-toolbar-panel] *), [data-theme='hacker'] h4:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='font-semibold']:not([data-toolbar-panel] *), [data-theme='hacker'] [class*='font-bold']:not([data-toolbar-panel] *) {
            color: #00ff00 !important;
            text-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
          }
          [data-theme='hacker'] p:not([data-toolbar-panel] *), [data-theme='hacker'] span:not(.dot-glow):not(.icon-glow):not([data-toolbar-panel] *),
          [data-theme='hacker'] div:not([class*='bg-']):not([data-toolbar-panel]):not([data-toolbar-panel] *) {
            color: #00ff00 !important;
          }
          [data-theme='hacker'] [class*='text-slate-500']:not([data-toolbar-panel] *), [data-theme='hacker'] [class*='text-slate-400']:not([data-toolbar-panel] *),
          [data-theme='hacker'] [class*='text-slate-600']:not([data-toolbar-panel] *), [data-theme='hacker'] [class*='text-gray-500']:not([data-toolbar-panel] *) {
            color: #88ff88 !important;
          }
        `}</style>

        {/* Sidebar - hidden on G3Dex and GGGCrypto for full-width experience */}
        {currentPageName !== 'G3Dex' && currentPageName !== 'GGGCrypto' && (
        <Sidebar 
          isCollapsed={sidebarCollapsed}
          width={sidebarWidth}
          onResize={setSidebarWidth}
          onResizeDraggingChange={setSidebarResizing}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          currentPage={getPageId(currentPageName)}
          startNavCollapsed={!tourPreview && (!onboardingFetched || initialWelcome.current || onboarding?.welcome_overview_pending === true)}
          profile={profile}
          onStatusChange={handleStatusChange}
          notifications={notifications}
          onDMPolicyChange={handleDMPolicyChange}
          theme={theme}
          onThemeToggle={setTheme}
        />
        )}

      {/* Top Bar - hidden on G3Dex and GGGCrypto for full-width experience */}
      {currentPageName !== 'G3Dex' && currentPageName !== 'GGGCrypto' && (
        <TopBar 
          mode={mode}
          onModeChange={setMode}
          profile={profile}
          currentUser={currentUser}
          notifications={notifications}
          onSearch={handleSearch}
          onQuickCreate={() => setQuickCreateOpen(true)}
          onNotificationAction={handleNotificationAction}
          sidebarCollapsed={sidebarCollapsed}
          isCollapsed={topbarCollapsed}
          onToggleCollapse={() => setTopbarCollapsed(!topbarCollapsed)}
          isHidden={topbarHidden}
          onToggleHidden={() => setTopbarHidden(value => !value)}
          canopyControl={canopyControl}
          currentPageName={currentPageName}
        />
      )}

      {/* Beta Ticker removed - out of beta */}

      {/* Live Broadcast Banner - now rendered inside TopBar */}

      {/* Announcement Banner moved inside main */}
        <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 20s linear infinite;
        }
        `}</style>

        {/* Main Content */}
        <main
          data-page={currentPageName}
          data-cmd-view={cmdViewMode || 'standard'}
          className={cn(
              "nav-width-aware min-h-screen transition-all duration-300",
              (currentPageName === 'G3Dex' || currentPageName === 'GGGCrypto')
                ? "pl-0"
                : sidebarCollapsed ? "pl-0 md:pl-[var(--collapsed-nav-width)]" : "pl-0 md:pl-16 lg:pl-[var(--expanded-nav-width)]",
              "pr-0",
              (currentPageName === 'G3Dex' || currentPageName === 'GGGCrypto')
                ? "pt-0"
                : (topbarHidden ? "pt-[env(safe-area-inset-top,0px)]" : topbarCollapsed ? "pt-8" : "pt-28"),
              "canopy-page",
          currentPageName === 'CommandDeck' && cmdViewMode === 'compact' ? "cmd-compact" : "",
          currentPageName === 'CommandDeck' && cmdViewMode === 'analytics' ? "cmd-analytics" : ""
        )}>
        <AnnouncementBanner />
        {!tourPreview && onboarding?.status === 'skipped' && ['CommandDeck', 'Settings'].includes(currentPageName) && <ResumeOnboardingBanner />}
        {!tourPreview && <MobilePullRefresh page={currentPageName} />}
        {currentPageName === 'CommandDeck' ? 
          React.cloneElement(children, { theme, onThemeToggle: setTheme }) : 
          children
        }
      </main>

      {/* Quick Create Modal */}
      <QuickCreateModal 
        open={quickCreateOpen}
        onClose={() => setQuickCreateOpen(false)}
        onCreate={handleCreate}
      />

      {/* Profile Drawers */}
      {openProfileUserIds.map((uid, idx) => (
                    <ProfileDrawer
                      key={uid}
                      userId={uid}
                      offsetIndex={idx}
                      onClose={() => closeProfile(uid)}
                    />
                  ))}

      {/* Search Modal */}
      {searchOpen && isMemberDirectoryQuery(canopySearch) ? <AdvancedSearchModal
        open initialQuery={canopySearch} onClose={() => setSearchOpen(false)} onSelect={handleSearchSelect}
      /> : <SearchModal
        open={searchOpen}
        initialQuery={canopySearch}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSearchSelect}
      />}

      {/* Floating Chat Widget */}
      {floatingChat && (
        <FloatingChatWidget
          key={floatingChat.draftKey}
          initialMessage={floatingChat.draft}
          recipientId={floatingChat.recipientId}
          recipientName={floatingChat.recipientName}
          recipientAvatar={floatingChat.recipientAvatar}
          onClose={() => setFloatingChat(null)}
        />
      )}

      {/* Search Project Detail Panel */}
      {searchProject && (
        <FloatingPanel title={searchProject.title || 'Project Details'} onClose={() => setSearchProject(null)}>
          <span data-detail-focus hidden />
          <ProjectDetailCard project={searchProject} />
        </FloatingPanel>
      )}

      {/* Global Side Panel Nudge */}
      {!tourPreview && <GlobalSidePanelNudge />}

      {/* Floating Side Panel for non-CommandDeck pages */}
      {floatingSidePanelOpen && currentPageName !== 'CommandDeck' && (
        <SidePanel
          matches={[]}
          meetings={[]}
          profile={profile}
          isOpen={true}
          onToggle={() => setFloatingSidePanelOpen(false)}
        />
      )}

      {/* Global Photo Viewer */}
      <GlobalPhotoViewer />
      {!tourPreview && <WalkthroughManager />}

      {/* Hero Gallery Viewer */}
      <HeroGalleryViewer />

      {!tourPreview && <>
        <DatingMatchesPopup currentUser={currentUser} />
        <GlobalAlertPopup />
        <LearnTutorialPopup profile={profile} onRewardGGG={async (amount, reason) => { if (profile?.user_id) { const { awardGGG } = await import('@/lib/awardGGG'); await awardGGG(profile.user_id, amount, 'learn_tutorial', reason || 'Tutorial completion reward', 'reward'); queryClient.invalidateQueries({ queryKey: ['myProfile'] }); } }} />
        {currentUser && <MeetingReminderService />}
      </>}

              {/* Mobile Close Button - shows X on secondary pages */}
              <MobileCloseButton currentPageName={currentPageName} />

              {/* Mobile Bottom Tab Bar */}
              <MobileTabBar 
                currentPage={currentPageName}
                onWalletOpen={() => setMobileWalletOpen(true)}
                onMenuOpen={() => setMobileMenuOpen(true)}
              />

              {/* Mobile Wallet Sheet */}
              <MobileWalletSheet 
                open={mobileWalletOpen} 
                onOpenChange={setMobileWalletOpen} 
              />

              {/* Mobile Menu Sheet */}
              <MobileMenuSheet 
                theme={theme}
                profile={profile}
                notifications={notifications}
                onStatusChange={handleStatusChange}
                leaderTier={profile?.leader_tier}
                open={mobileMenuOpen} 
                onOpenChange={setMobileMenuOpen} 
              />

              {/* Fullscreen Matches Swiper */}
              <FullscreenMatchesSwiper
                open={fullscreenMatchesOpen}
                onClose={() => setFullscreenMatchesOpen(false)}
              />

      {/* Live Achievement Toasts */}
      {!tourPreview && profileReady && profile?.status !== 'dnd' && <LiveAchievementToasts />}

      {/* Video Background Toolbar */}
      <VideoBackgroundToolbar theme={theme} onThemeToggle={setTheme} currentPageName={currentPageName} notifications={notifications} />
      {!tourPreview && <SurfaceHeroControls page={currentPageName} theme={theme} />}

      {!tourPreview && (showWelcomeOverview ? (
        <FirstVisitTour key={onboarding.id} onboarding={onboarding} userEmail={currentUser.email} />
      ) : (
        <WelcomeCourse key={currentUser.id} userId={currentUser.id} ready={courseReady} newMember={newMember} remindersEnabled={profile?.status !== 'dnd'} />
      ))}
    </div>
    </LiveActivity>
  );
}

export default function Layout({ children, currentPageName }) {
  // CRITICAL: Public pages bypass ALL hooks and render immediately
  if (PUBLIC_PAGES.includes(currentPageName)) {
    return <>{children}</>;
  }
  
  // Non-public pages use the authenticated layout with hooks, wrapped in error boundary
  // key={currentPageName} resets the error boundary on page navigation
  return (
    <ErrorBoundary key={currentPageName}>
      <AuthenticatedLayout currentPageName={currentPageName}>{children}</AuthenticatedLayout>
    </ErrorBoundary>
  );
}