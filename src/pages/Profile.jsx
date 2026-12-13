import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import RecordKeepActions from '@/components/watch/RecordKeepActions';
import { deepDiveTarget } from '@/components/deepdive/deepDiveTargets';
import ProfileHeroLogo from '@/components/profile/ProfileHeroLogo';
import ProfileHeroUpload from '@/components/profile/ProfileHeroUpload';
import ProfileRankBadge from '@/components/profile/ProfileRankBadge';
import useProfileHeroImage from '@/components/profile/useProfileHeroImage';
import PublicMemberProfile from '@/components/publicprofile/PublicMemberProfile';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import SkillsPicker from '@/components/SkillsPicker';
import SpiritualProfileEditor from '@/components/profile/SpiritualProfileEditor';
import MysticalProfileEditor from '@/components/profile/MysticalProfileEditor';
import AvatarUploader from '@/components/profile/AvatarUploader';
import DigitalCardArtworkTab from '@/components/profile/DigitalCardArtworkTab';
import { presenceAvatar } from '@/components/community/presenceAvatar';
import ProfileArtworkGenerator from '@/components/profile/ProfileArtworkGenerator';
import OnboardingDataEditor from '@/components/profile/OnboardingDataEditor';
import ConnectionPreferencesEditor from '@/components/profile/ConnectionPreferencesEditor';
import AscensionLadderPopover from '@/components/profile/AscensionLadderPopover';
import PortfolioSection from '@/components/profile/PortfolioSection';
import EndorsementsSection from '@/components/profile/EndorsementsSection';
import SocialLinksEditor from '@/components/profile/SocialLinksEditor';
import SocialLinksDisplay from '@/components/profile/SocialLinksDisplay';
import DetailedBioEditor from '@/components/profile/DetailedBioEditor';
import FeaturedShowcase from '@/components/profile/FeaturedShowcase';
import TrustNetworkGraph from '@/components/reputation/TrustNetworkGraph';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from
"@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  User,
  Edit,
  Save,
  X,
  Coins,
  TrendingUp,
  Users,
  Calendar,
  MapPin,
  Globe,
  Plus,
  Star,
  Crown,
  Target,
  Heart,
  Compass,
  BadgeCheck,
  MessageSquare,
  Award,
  Medal,
  ChevronDown,
  BookOpen,
  Folder,
  BarChart3,
  Contact,
  Activity,
  Network,
  CreditCard,
  RefreshCw
} from
"lucide-react";

import ProgressRing from '@/components/hud/ProgressRing';
import RPRing from '@/components/reputation/RPRing';
import { getRPRank, RP_LADDER } from '@/components/reputation/rpUtils';
import RankedAvatar from '@/components/reputation/RankedAvatar';
import { AffiliateBadge, getAffiliateTier } from '@/components/reputation/affiliateBadges';
import PhotoViewer from '@/components/profile/PhotoViewer';
import TrustScoreCard from '@/components/trust/TrustScoreCard';
import ReputationScoresCard from '@/components/reputation/ReputationScoresCard';
import InfluenceRatingVisualizer from '@/components/profile/InfluenceRatingVisualizer';
import UserRolesPanel from '@/components/roles/UserRolesPanel';
import MetricTile from '@/components/hud/MetricTile';
import BadgesBar from '@/components/badges/BadgesBar';
import BadgesGlossaryModal from '@/components/badges/BadgesGlossaryModal';
import Step7Dating from '@/components/onboarding/Step7Dating';
import ProfileMetrics from '@/components/profile/ProfileMetrics';
import QuickBoostButton from '@/components/boost/QuickBoostButton';
import BoostStatusBadge from '@/components/boost/BoostStatusBadge';
import CreatorMonetizationTab from '@/components/creator/CreatorMonetizationTab';
import TipButton from '@/components/creator/TipButton';
import OptOutSettings from '@/components/profile/OptOutSettings';
import PerformanceScoreCard from '@/components/merit/PerformanceScoreCard';
import { createPageUrl } from '@/utils';
import { trackUpdateProfile } from '@/components/gamification/challengeTracker';
import FriendRequestButton from '@/components/friends/FriendRequestButton';
import FriendRequestsPanel from '@/components/friends/FriendRequestsPanel';
import FriendsList from '@/components/friends/FriendsList';
import DestinyCardReadings from '@/components/destiny/DestinyCardReadings';
import MBTIAssessment from '@/components/profile/MBTIAssessment';
import { getDestinyCardMeaning } from '@/components/destiny/destinyCardsData';
import FileStorageSection from '@/components/profile/FileStorageSection';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import CollapsibleProfileCard from '@/components/profile/CollapsibleProfileCard';
import JournalTab from '@/components/profile/JournalTab';
import GaiaBankTab from '@/components/bank/GaiaBankTab';
import DealsTab from '@/components/deals/DealsTab.jsx';
import ProjectsTab from '@/components/profile/ProjectsTab';
import PersonalAnalyticsDashboard from '@/components/profile/PersonalAnalyticsDashboard';
import ImpactDashboardTab from '@/components/impact/ImpactDashboardTab.jsx';
import MissionDashboardTab from '@/components/profile/MissionDashboardTab';
import MissionGridLauncher from '@/components/profile/MissionGridLauncher';
import ReputationActivityBreakdown from '@/components/reputation/ReputationActivityBreakdown';
import Leader144KProgress from '@/components/leader/Leader144KProgress';
import MyContactsTab from '@/components/profile/MyContactsTab';
import AvailabilitySettings from '@/components/booking/AvailabilitySettings';
import MilestoneProgressTracker from '@/components/profile/MilestoneProgressTracker';
import ProfileActionButtons from '@/components/profile/ProfileActionButtons';
import BusinessCardDialog from '@/components/profile/BusinessCardDialog';
import LinkTreeEditorPanel from '@/components/publicprofile/LinkTreeEditorPanel';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function Profile() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const directoryMember = params.get('directoryMember');
  const memberId = directoryMember || params.get('member');
  return memberId ? <PublicMemberProfile memberId={memberId} directory={!!directoryMember} /> : <AccountProfile />;
}

function AccountProfile() {
  const { hash, key: locationKey } = useLocation();
  const openMysticalProfile = hash === '#mystical-profile';
  const [viewerOpen, setViewerOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const [skillsPickerOpen, setSkillsPickerOpen] = useState(false);
  const [editingSpiritualProfile, setEditingSpiritualProfile] = useState(false);
  const [editingMysticalProfile, setEditingMysticalProfile] = useState(false);
  const [editingIntentions, setEditingIntentions] = useState(false);
  const [editingSocialLinks, setEditingSocialLinks] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [intentionsData, setIntentionsData] = useState([]);
  const [newIntention, setNewIntention] = useState('');
  const [badgeGlossaryOpen, setBadgeGlossaryOpen] = useState(false);
  const [businessCardOpen, setBusinessCardOpen] = useState(false);
  const [linkTreeVisited, setLinkTreeVisited] = useState(false);
  const [mbtiRetakeOpen, setMbtiRetakeOpen] = useState(false);
  const queryClient = useQueryClient();

  // Reactively track ?id= so profile updates on soft navigation
  const [viewingUserId, setViewingUserId] = useState(() => new URLSearchParams(window.location.search).get('id'));
  useEffect(() => {
    const check = () => { const id = new URLSearchParams(window.location.search).get('id'); setViewingUserId(p => p !== id ? id : p); };
    window.addEventListener('popstate', check);
    const t = setInterval(check, 250);
    return () => { window.removeEventListener('popstate', check); clearInterval(t); };
  }, []);

  const { user: currentUser } = useAuth();

  // Reuse the signed-in profile already loaded by the app layout.
  const { data: currentUserProfiles } = useQuery({
    queryKey: ['myProfile', currentUser?.email],
    queryFn: () => base44.entities.UserProfile.filter({ user_id: currentUser.email }, '-updated_date', 1),
    enabled: !!currentUser?.email,
    staleTime: 1800000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
  const currentUserProfile = currentUserProfiles?.[0];

  // If viewing another user's profile via ?id=, fetch that user's profile
  // Otherwise fetch the current user's own profile
  const targetUserId = viewingUserId || currentUser?.email;
  const isOwnProfile = !viewingUserId || viewingUserId === currentUser?.email;

  const profileQueryKey = ['userProfile', targetUserId];
  const { data: profiles, isError: profileLoadFailed, isLoading: profilesLoading, isFetching: isRefreshingProfile, refetch: refreshProfile } = useQuery({
    queryKey: profileQueryKey,
    queryFn: async () => {
      if (viewingUserId) {
        const bySA = await base44.entities.UserProfile.filter({ sa_number: viewingUserId }, '-updated_date', 1);
        if (bySA.length > 0) return bySA;
        return base44.entities.UserProfile.filter({ user_id: viewingUserId }, '-updated_date', 1);
      }
      return base44.entities.UserProfile.filter({ user_id: currentUser.email }, '-updated_date', 1);
    },
    enabled: !!targetUserId,
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const { data: datingProfiles, isFetching: isRefreshingDatingProfile, refetch: refreshDatingProfile } = useQuery({
    queryKey: ['datingProfile', targetUserId],
    queryFn: () => base44.entities.DatingProfile.filter({ user_id: targetUserId }, '-updated_date', 1),
    enabled: !!targetUserId && !!viewingUserId,
    staleTime: 1800000,
    refetchOnWindowFocus: false,
  });
  const datingProfile = datingProfiles?.[0];

  // Build profile from UserProfile, or fall back to DatingProfile for demo profiles
  const rawProfile = profiles?.[0];
  const profile = rawProfile || (datingProfile ? {
    user_id: datingProfile.user_id,
    display_name: datingProfile.display_name,
    avatar_url: datingProfile.avatar_url,
    bio: datingProfile.bio,
    location: datingProfile.location,
    region: datingProfile.location,
    is_demo_dating_profile: true
  } : null);
  const heroImage = useProfileHeroImage(profile?.hero_image_url);
  const avatarImage = profile?.avatar_url ?? profile?.gallery_images?.find(Boolean);
  const profileLoaded = !profilesLoading && profiles !== undefined;

  useEffect(() => {
    if (!openMysticalProfile || !profileLoaded) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById('mystical-profile')?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [openMysticalProfile, locationKey, profileLoaded]);

  const handleRefreshProfile = async () => {
    try {
      const result = await refreshProfile({ throwOnError: true });
      if (viewingUserId && !result.data?.length) await refreshDatingProfile({ throwOnError: true });
      toast.success('Profile refreshed');
    } catch {
      toast.error('Could not refresh the profile. Try again.');
    }
  };
  
  // Use SA# for all database queries if available, fallback to user_id
  const userIdentifier = profile?.sa_number || profile?.user_id;

  const [datingData, setDatingData] = useState(null);
  const showDatingTab = !!(profile && (
    profile.relationship_status === 'single' ||
    profile.relationship_status === 'open' ||
    (profile.relationship_type_seeking || []).includes('polyamorous') ||
    (profile.relationship_type_seeking || []).includes('open')));


  useEffect(() => {
    if (profile) {
      setDatingData({
        relationship_status: profile.relationship_status,
        relationship_type_seeking: profile.relationship_type_seeking || [],
        dating_preferences: profile.dating_preferences || {},
        qualities_seeking: profile.qualities_seeking || [],
        qualities_providing: profile.qualities_providing || []
      });
    }
  }, [profile?.id]);

  const ROLE_LABELS = { member: 'Member', contributor: 'Contributor', moderator: 'Moderator', guardian: 'Guardian', reviewer: 'Reviewer', council_member: 'Council Member', administrator: 'Administrator', architect: 'Architect', founder_custodian: 'Founder' };

  // Fetch user skills (always by user_id/email, since SkillsPicker saves with email)
  const { data: skills = [] } = useQuery({
    queryKey: ['skills', profile?.user_id],
    queryFn: () => base44.entities.Skill.filter({ user_id: profile.user_id }),
    enabled: !!profile?.user_id,
    staleTime: 1800000,
    refetchOnWindowFocus: false,
  });

  // Fetch desires
  const { data: desires = [] } = useQuery({
    queryKey: ['desires', userIdentifier],
    queryFn: () => base44.entities.UserDesire.filter({ user_id: userIdentifier }),
    enabled: !!userIdentifier,
    staleTime: 1800000,
    refetchOnWindowFocus: false,
  });

  // Fetch hopes
  const { data: hopes = [] } = useQuery({
    queryKey: ['hopes', userIdentifier],
    queryFn: () => base44.entities.UserHope.filter({ user_id: userIdentifier }),
    enabled: !!userIdentifier,
    staleTime: 1800000,
    refetchOnWindowFocus: false,
  });

  // Fetch intentions
  const { data: intentions = [] } = useQuery({
    queryKey: ['intentions', userIdentifier],
    queryFn: () => base44.entities.UserIntention.filter({ user_id: userIdentifier }),
    enabled: !!userIdentifier,
    staleTime: 1800000,
    refetchOnWindowFocus: false,
  });

  // Fetch badges by SA# (preferred identifier)
  const { data: profileBadges = [] } = useQuery({
    queryKey: ['userBadges', userIdentifier],
    queryFn: () => base44.entities.Badge.filter({ user_id: userIdentifier, status: 'active' }, '-created_date', 500),
    enabled: !!userIdentifier,
    staleTime: 1800000,
    refetchOnWindowFocus: false,
  });

  // Active roles (for Founder badge)
  const { data: activeRoles = [] } = useQuery({
    queryKey: ['userRoles', userIdentifier],
    queryFn: () => base44.entities.UserRole.filter({ user_id: userIdentifier, status: 'active' }),
    enabled: !!userIdentifier,
    staleTime: 1800000,
    refetchOnWindowFocus: false,
  });

  // Fetch testimonials
  const { data: testimonials = [] } = useQuery({
    queryKey: ['userTestimonials', userIdentifier],
    queryFn: () => base44.entities.Testimonial.filter({ to_user_id: userIdentifier }),
    enabled: !!userIdentifier,
    staleTime: 600000,
    refetchOnWindowFocus: false,
  });

  // Fetch followers
  const { data: followers = [] } = useQuery({
    queryKey: ['followers', userIdentifier],
    queryFn: () => base44.entities.Follow.filter({ following_id: userIdentifier }),
    enabled: !!userIdentifier,
    staleTime: 600000,
    refetchOnWindowFocus: false,
  });

  // Fetch following
  const { data: following = [] } = useQuery({
    queryKey: ['following', userIdentifier],
    queryFn: () => base44.entities.Follow.filter({ follower_id: userIdentifier }),
    enabled: !!userIdentifier,
    staleTime: 600000,
    refetchOnWindowFocus: false,
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: (followId) => base44.entities.Follow.delete(followId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['following'] });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (data) => {
      if (rawProfile?.id) return base44.entities.UserProfile.update(rawProfile.id, data);
      if (!isOwnProfile || !currentUser?.email || !('avatar_url' in data || 'hero_image_url' in data)) {
        throw new Error('Profile not loaded');
      }
      const [existing] = await base44.entities.UserProfile.filter({ user_id: currentUser.email }, '-updated_date', 1);
      if (existing) return base44.entities.UserProfile.update(existing.id, data);
      const handle = currentUser.email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') || 'agent';
      return base44.entities.UserProfile.create({ user_id: currentUser.email, display_name: currentUser.full_name || handle, handle: `${handle}_${currentUser.id.slice(-8)}`, ...data });
    },
    onSuccess: async (savedProfile, changes) => {
      await queryClient.cancelQueries({ queryKey: profileQueryKey, exact: true });
      queryClient.setQueryData(profileQueryKey, old => [{ ...old?.[0], ...savedProfile, ...changes }]);
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      if ('avatar_url' in changes || 'hero_image_url' in changes) {
        queryClient.invalidateQueries({ queryKey: ['profile', savedProfile?.user_id || rawProfile?.user_id] });
      }
      setIsEditing(false);
      // Track challenge progress for updating profile
      if (userIdentifier) {
        trackUpdateProfile(userIdentifier);
      }
    }
  });

  const handleEdit = () => {
    setEditData({
      display_name: profile?.display_name || '',
      bio: profile?.bio || '',
      region: profile?.region || '',
      timezone: profile?.timezone || '',
      phone_number: profile?.phone_number || ''
    });
    setIsEditing(true);
  };

  const handleSave = () => {
    updateMutation.mutate(editData);
  };

  const handleAvatarUpdate = async (avatarUrl) => {
    const saved = await updateMutation.mutateAsync({ avatar_url: avatarUrl || '' });
    const queries = ['profiles', 'currentUserProfile', 'dock-online-members', 'allLiveStatuses', 'member-directory-presence', 'allUserProfilesPanel', 'public-contact'];
    try {
      const presence = base44.entities.LiveStatus;
      const [record] = await presence.filter({ user_id: currentUser.email }, '-updated_date', 1);
      const avatar = presenceAvatar({ ...rawProfile, ...saved, avatar_url: avatarUrl || '' }, record?.visible_to);
      if (record) await presence.update(record.id, { avatar_url: avatar });
      else if (avatar) await presence.create({ user_id: currentUser.email, avatar_url: avatar, status: 'offline' });
    } catch (error) {
      console.warn('Could not sync the saved profile photo to presence', error);
    } finally {
      await Promise.all(queries.map(key => queryClient.invalidateQueries({ queryKey: [key] })));
    }
  };

  const handleSpiritualProfileSave = async (spiritualData) => {
    await base44.entities.UserProfile.update(profile.id, spiritualData);
    queryClient.invalidateQueries({ queryKey: ['userProfile'] });
    queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    queryClient.refetchQueries({ queryKey: ['userProfile', targetUserId] });
    setEditingSpiritualProfile(false);
  };

  const handleMysticalProfileSave = async (data) => {
    await base44.entities.UserProfile.update(profile.id, data);
    queryClient.invalidateQueries({ queryKey: ['userProfile'] }); queryClient.invalidateQueries({ queryKey: ['myProfile'] });
    setEditingMysticalProfile(false);
  };

  const handleIntentionsEdit = () => {
    setIntentionsData(profile?.intentions || []);
    setEditingIntentions(true);
  };

  const handleIntentionsSave = async () => {
    await updateMutation.mutateAsync({ intentions: intentionsData });
    setEditingIntentions(false);
  };

  const addIntention = () => {
    if (newIntention.trim() && !intentionsData.includes(newIntention.trim())) {
      setIntentionsData([...intentionsData, newIntention.trim()]);
      setNewIntention('');
    }
  };

  const removeIntention = (intention) => {
    setIntentionsData(intentionsData.filter((i) => i !== intention));
  };

  const deleteTestimonialMutation = useMutation({
    mutationFn: (id) => base44.entities.Testimonial.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userTestimonials'] });
    }
  });

  const rpPoints = profile?.rp_points ?? profile?.rank_points ?? 0;
  // Use stored rank_code if available, otherwise calculate from points
  const storedRankCode = profile?.rp_rank_code || profile?.rank_code || null;
  const calculatedRpInfo = getRPRank(rpPoints);
  const rpInfo = storedRankCode 
    ? (RP_LADDER.find(r => r.code === storedRankCode) || calculatedRpInfo)
    : calculatedRpInfo;

  // Fetch affiliate code for the target user
  const { data: affiliateCodes = [] } = useQuery({
    queryKey: ['affiliateCodes', userIdentifier],
    queryFn: () => base44.entities.AffiliateCode.filter({ user_id: userIdentifier }),
    enabled: !!userIdentifier,
    staleTime: 3600000,
    refetchOnWindowFocus: false,
  });
  const affiliateCode = affiliateCodes?.[0];
  const affiliatePaidCount = affiliateCode?.total_paid || 0;
  const affiliateTier = getAffiliateTier(affiliatePaidCount);

  // Wallet query - only run if profile exists and is not a demo profile
  const { data: walletRes } = useQuery({
    queryKey: ['wallet', userIdentifier],
    queryFn: async () => {
      try {
        const { data } = await base44.functions.invoke('walletEngine', {
          action: 'getWallet',
          payload: { user_id: userIdentifier }
        });
        return data;
      } catch {
        return null;
      }
    },
    enabled: !!userIdentifier && !profile?.is_demo_dating_profile && !userIdentifier?.includes('demo'),
    retry: false
  });

  if (profileLoadFailed && !profile) return <div className="mx-auto max-w-2xl space-y-3 p-6" role="alert">
    <p>Could not load this profile.</p>
    <Button variant="outline" disabled={isRefreshingProfile} onClick={() => refreshProfile()}>Retry</Button>
  </div>;
  // Show loading spinner only while the profile request is pending.
  if (profilesLoading) {
    return (<div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600" /></div>);
  }
  const profileNotFound = viewingUserId && profiles !== undefined && datingProfiles !== undefined && !profile;
  if (profileNotFound) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 p-6 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="pt-8 pb-6 text-center">
            <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-slate-900 mb-2">Profile Not Found</h2>
            <p className="text-slate-500 mb-6">This user profile doesn't exist or may have been removed.</p>
            <Button onClick={() => window.history.back()} variant="outline" className="rounded-xl">Go Back</Button>
          </CardContent>
        </Card>
      </div>);
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 p-3 md:p-6">
      <div {...(rawProfile?.profile_visibility === 'public' && deepDiveTarget('person', rawProfile.id, rawProfile.display_name))} className="max-w-4xl mx-auto">
        {/* Profile Header */}
        <Card className="mb-6 overflow-hidden">
          <div className="relative h-40 md:h-64 bg-gradient-to-r from-violet-500 to-purple-600 group">
            {heroImage ? (
              <img
                src={heroImage}
                alt="Profile Hero"
                className="w-full h-full object-cover hero-image"
                data-no-filter="true"
                style={{ filter: 'none' }} />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-violet-500 to-purple-600" />
            )}
            
            {/* Rank Badge */}
            <div className="absolute top-2 left-2 z-20 md:top-3 md:left-3">
              <ProfileRankBadge rank={rpInfo} points={rpPoints} size={typeof window !== 'undefined' && window.innerWidth < 640 ? 72 : 144} />
            </div>
            
            <ProfileHeroLogo saNumber={profile?.sa_number} />
            
            {/* Recent & Current Badges - Large Display at Bottom of Hero */}
            <div className="absolute bottom-0 left-0 right-0 px-2 pb-2 md:px-4 md:pb-4 z-10">
              <div className="flex items-center gap-2 md:gap-4 bg-black/50 backdrop-blur-sm rounded-xl px-3 py-2 md:px-5 md:py-3">
                <span className="text-white/90 text-xs md:text-sm font-semibold shrink-0 hidden sm:inline">Recent Badges:</span>
                <div className="flex items-center gap-2 md:gap-3 overflow-x-auto scrollbar-hide flex-1">
                  {profileBadges.slice(0, 6).map((badge) => (
                    <div key={badge.id} className="shrink-0 group relative">
                      {badge.image_url ? (
                        <img 
                          src={badge.image_url} 
                          alt={badge.badge_type || 'Badge'} 
                          className="w-10 h-10 md:w-20 md:h-20 object-contain drop-shadow-lg hover:scale-110 transition-transform cursor-pointer"
                          title={badge.badge_type?.replace(/_/g, ' ')}
                        />
                      ) : (
                        <div className="w-10 h-10 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-lg md:text-2xl font-bold shadow-lg">
                          {badge.badge_type?.[0]?.toUpperCase() || '★'}
                        </div>
                      )}
                      <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-20">
                        {badge.badge_type?.replace(/_/g, ' ')}
                      </div>
                    </div>
                  ))}
                  {profileBadges.length === 0 && (
                    <span className="text-white/70 text-sm italic">No badges earned yet</span>
                  )}
                </div>
              </div>
            </div>
            
            {isOwnProfile && currentUser && <ProfileHeroUpload onSave={reference => updateMutation.mutateAsync({ hero_image_url: reference })} />}
          </div>
          <CardContent className="bg-purple-100 text-zinc-500 pt-4 p-3 md:p-6 relative">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-6">
              <div className="cursor-pointer shrink-0" onClick={() => setViewerOpen(true)} title="View photos">
                <RankedAvatar
                  key={avatarImage || 'default-profile-avatar'}
                  src={avatarImage}
                  name={profile?.display_name}
                  size={80}
                  leaderTier={profile?.leader_tier}
                  rpRankCode={profile?.rp_rank_code || profile?.rank_code}
                  rpPoints={profile?.rp_points || profile?.rank_points}
                  userId={profile?.user_id}
                  status={profile?.status}
                  saNumber={profile?.sa_number}
                  showPhotoIcon={false}
                  galleryImages={profile?.gallery_images} />

              </div>
              <div className="flex-1 min-w-0 pt-0 sm:pt-2">
                <div className="flex items-center justify-center sm:justify-start gap-2 sm:gap-3 flex-wrap">
                  {/* Photo icon next to name */}
                  {(profile?.gallery_images?.length > 0 || profile?.avatar_url) && (
                    <button 
                      onClick={() => setViewerOpen(true)} 
                      className="text-violet-500 hover:text-violet-700 transition-colors"
                      title="View photos"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                    </button>
                  )}
                  <h1 className="text-slate-900 dark:text-white text-xl sm:text-2xl font-bold">{profile?.display_name || currentUser?.full_name || 'User'}</h1>
                  <Button type="button" variant="outline" size="icon" aria-label="Refresh profile" title="Refresh profile" disabled={isRefreshingProfile || isRefreshingDatingProfile || !targetUserId} onClick={handleRefreshProfile}>
                    <RefreshCw className={isRefreshingProfile || isRefreshingDatingProfile ? 'animate-spin' : ''} aria-hidden="true" />
                  </Button>
                  {!isOwnProfile && rawProfile && (!rawProfile.profile_visibility || rawProfile.profile_visibility === 'public') && <RecordKeepActions type="person" id={rawProfile.id} title={rawProfile.display_name} route={rawProfile.sa_number ? `/Profile?id=${encodeURIComponent(rawProfile.sa_number)}` : undefined} />}
                  {profile?.tagline &&
                  <span className="text-slate-600 text-sm italic hidden sm:inline">— {profile.tagline}</span>
                  }
                  {profile?.leader_tier === 'verified144k' &&
                  <Badge className="bg-amber-100 text-amber-700">
                      <Crown className="w-3 h-3 mr-1" />
                      144K Leader
                    </Badge>
                  }
                  {profile?.leader_tier === 'candidate' &&
                  <Badge variant="outline">Leader Candidate</Badge>
                  }

                  {/* Render all active roles as badges */}
                  {activeRoles?.map?.((r) =>
                  <Badge key={r.id} variant="secondary" className="capitalize">
                      {ROLE_LABELS[r.role_code] || r.role_code.replace(/_/g, ' ')}
                    </Badge>
                  )}
                  <TooltipProvider delayDuration={100}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-violet-100 text-violet-700 cursor-help">
                          <TrendingUp className="w-3 h-3 mr-1" /> {Math.round(profile?.influence_score || 0)}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-xs">
                        <p className="font-semibold">Influence Score</p>
                        <p className="text-xs text-slate-300">Measures your reach and impact in the community based on followers, engagement, and content reach.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <TooltipProvider delayDuration={100}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge className="bg-blue-100 text-blue-700 cursor-help">
                          <BadgeCheck className="w-3 h-3 mr-1" /> {Math.round(profile?.expertise_score || 0)}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-xs">
                        <p className="font-semibold">Expertise Score</p>
                        <p className="text-xs text-slate-300">Based on verified skills, endorsements from peers, and demonstrated accomplishments.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <p className="text-blue-950 text-center sm:text-left text-sm">@{profile?.handle || currentUser?.email?.split('@')[0]} {profile?.sa_number ? `• SA#${profile.sa_number}` : ''}</p>
                {/* Joined Date */}
                {profile?.created_date &&
                <p className="text-sm text-slate-500 mt-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Joined {new Date(profile.created_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    <span className="text-slate-400">
                      ({Math.floor((Date.now() - new Date(profile.created_date).getTime()) / (1000 * 60 * 60 * 24))} days ago)
                    </span>
                  </p>
                }
                {/* Social Links */}
                <SocialLinksDisplay socialLinks={profile?.social_links} className="mt-2" />
                </div>
              {isOwnProfile ?
              <div className="flex items-center gap-1 sm:gap-2 flex-wrap justify-center sm:justify-end">
                                          <BoostStatusBadge userId={profile?.user_id} />
                                          <QuickBoostButton size="sm" variant="outline" />
                                          <Button
                  variant="outline"
                  className="rounded-xl gap-1"
                  onClick={() => setBusinessCardOpen(true)}
                  title="Digital Business Card">
                  <CreditCard className="w-4 h-4" />
                  <span className="hidden sm:inline">Card</span>
                </Button>
                <Button asChild size="sm" variant="outline"><a href="/LinkTreeEditor">Edit LinkTree</a></Button>
                                          <Button
                  variant="outline"
                  className="rounded-xl gap-2"
                  data-tour-edit-profile={isEditing ? undefined : ''}
                  onClick={isEditing ? () => setIsEditing(false) : handleEdit}>

                                            {isEditing ?
                  <>
                                                <X className="w-4 h-4" />
                                                Cancel
                                              </> :

                  <>
                                                <Edit className="w-4 h-4" />
                                                Edit Profile
                                              </>
                  }
                                          </Button>
                                        </div> :

              <ProfileActionButtons profile={profile} currentUser={currentUser} currentUserProfile={currentUserProfile} />
              }
            </div>
          </CardContent>
        </Card>

        <Tabs key={openMysticalProfile ? locationKey : hash} defaultValue={openMysticalProfile ? 'spiritual' : isOwnProfile && ['#digital-card', '#projects', '#analytics'].includes(hash) ? hash.slice(1) : 'basic'} className="space-y-6" onValueChange={value => { if (value === 'linktree') setLinkTreeVisited(true); }}>
          <div className="flex flex-col gap-1 w-full max-w-4xl overflow-x-hidden">
            {/* Row 1 */}
            <TabsList className="flex overflow-x-auto scrollbar-hide justify-start w-full gap-1 h-auto p-1 flex-nowrap md:flex-wrap">
              <TabsTrigger value="basic" className="text-xs sm:text-sm px-2 sm:px-3" title="Basic Info">
                <span className="hidden sm:inline">Basic Info</span>
                <User className="sm:hidden w-4 h-4" />
              </TabsTrigger>
              <TabsTrigger value="showcase" className="text-xs sm:text-sm px-2 sm:px-3" title="Showcase">
                <span className="hidden sm:inline">Showcase</span>
                <Star className="sm:hidden w-4 h-4" />
              </TabsTrigger>
              {isOwnProfile && (
                <TabsTrigger value="onboarding" className="text-xs sm:text-sm px-2 sm:px-3" title="Details">
                  <span className="hidden sm:inline">Details</span>
                  <Compass className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              <TabsTrigger value="spiritual" className="text-xs sm:text-sm px-2 sm:px-3" title="Spiritual">
                <span className="hidden sm:inline">Spiritual</span>
                <Star className="sm:hidden w-4 h-4" />
              </TabsTrigger>
              {isOwnProfile && (
                <TabsTrigger value="metrics" className="text-xs sm:text-sm px-2 sm:px-3" title="Metrics">
                  <span className="hidden sm:inline">Metrics</span>
                  <TrendingUp className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              <TabsTrigger value="stats" className="text-xs sm:text-sm px-2 sm:px-3" title="Stats">
                <span className="hidden sm:inline">Stats</span>
                <Target className="sm:hidden w-4 h-4" />
              </TabsTrigger>
              {isOwnProfile && <>
                <TabsTrigger value="linktree" className="text-xs sm:text-sm px-2 sm:px-3">LinkTree</TabsTrigger>
                <TabsTrigger value="digital-card" className="text-xs sm:text-sm px-2 sm:px-3">Digital Card</TabsTrigger>
              </>}
            </TabsList>
            {/* Row 2 */}
            <TabsList className="flex overflow-x-auto scrollbar-hide justify-start w-full gap-1 h-auto p-1 flex-nowrap md:flex-wrap">
              {isOwnProfile && (
                <TabsTrigger value="trust-network" className="text-xs sm:text-sm px-2 sm:px-3" title="Trust Network">
                  <span className="hidden sm:inline">Trust Network</span>
                  <Users className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              <TabsTrigger value="roles" className="text-xs sm:text-sm px-2 sm:px-3" title="Roles">
                <span className="hidden sm:inline">Roles</span>
                <Crown className="sm:hidden w-4 h-4" />
              </TabsTrigger>
              {isOwnProfile && (
                <TabsTrigger value="friends" className="text-xs sm:text-sm px-2 sm:px-3" title="Friends">
                  <span className="hidden sm:inline">Friends</span>
                  <Heart className="sm:hidden w-4 h-4" />
                  {following.length > 0 &&
                  <Badge className="ml-1 bg-violet-600 text-white h-4 px-1.5 text-[10px]">{following.length}</Badge>
                  }
                </TabsTrigger>
              )}
              {isOwnProfile &&
              <TabsTrigger value="monetization" className="text-xs sm:text-sm px-2 sm:px-3" title="Monetization">
                  <span className="hidden sm:inline">Monetization</span>
                  <Coins className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              }
              {isOwnProfile &&
              <TabsTrigger value="privacy" className="text-xs sm:text-sm px-2 sm:px-3" title="Privacy">
                  <span className="hidden sm:inline">Privacy</span>
                  <User className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              }
              {isOwnProfile && showDatingTab &&
              <TabsTrigger value="dating" className="text-xs sm:text-sm px-2 sm:px-3" title="Dating">
                  <span className="hidden sm:inline">Dating</span>
                  <Heart className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              }
              {isOwnProfile &&
              <TabsTrigger value="journal" className="text-xs sm:text-sm px-2 sm:px-3" title="Journal">
                  <span className="hidden sm:inline">Journal</span>
                  <BookOpen className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              }
              <TabsTrigger value="bank" className="text-xs sm:text-sm px-2 sm:px-3" title="Bank">
                  <span className="hidden sm:inline">Bank</span>
                  <Coins className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              {isOwnProfile && (
                <TabsTrigger value="deals" className="text-xs sm:text-sm px-2 sm:px-3" title="Deals">
                  <span className="hidden sm:inline">Deals</span>
                  <Target className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              {isOwnProfile && (
                <TabsTrigger value="projects" className="text-xs sm:text-sm px-2 sm:px-3" title="Projects">
                  <span className="hidden sm:inline">Projects</span>
                  <Folder className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              {isOwnProfile && (
                <TabsTrigger value="analytics" className="text-xs sm:text-sm px-2 sm:px-3" title="Analytics">
                  <span className="hidden sm:inline">Analytics</span>
                  <BarChart3 className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              {isOwnProfile && (
                <TabsTrigger value="144k" className="text-xs sm:text-sm px-2 sm:px-3" title="144K Path">
                  <span className="hidden sm:inline">144K Path</span>
                  <Crown className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              {isOwnProfile && (
                <TabsTrigger value="crm" className="text-xs sm:text-sm px-2 sm:px-3" title="CRM">
                  <span className="hidden sm:inline">CRM</span>
                  <Contact className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              {isOwnProfile && (
                <TabsTrigger value="missions" className="text-xs sm:text-sm px-2 sm:px-3" title="Missions">
                  <span className="hidden sm:inline">Missions</span>
                  <Target className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              {isOwnProfile && (
                <TabsTrigger value="mission-grid" className="text-xs sm:text-sm px-2 sm:px-3" title="Grid Viz">
                  <span className="hidden sm:inline">Grid Viz</span>
                  <Network className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              {isOwnProfile && (
                <TabsTrigger value="impact" className="text-xs sm:text-sm px-2 sm:px-3" title="Impact">
                  <span className="hidden sm:inline">Impact</span>
                  <Activity className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
              {isOwnProfile && (
                <TabsTrigger value="booking" className="text-xs sm:text-sm px-2 sm:px-3" title="Booking">
                  <span className="hidden sm:inline">Booking</span>
                  <Calendar className="sm:hidden w-4 h-4" />
                </TabsTrigger>
              )}
            </TabsList>
          </div>

          <TabsContent value="basic" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Avatar Uploader - only show for own profile */}
              {isOwnProfile &&
              <div>
                  <AvatarUploader
                  currentAvatar={avatarImage}
                  displayName={profile?.display_name}
                  onAvatarUpdate={handleAvatarUpdate} />
                  {rawProfile?.id && <div className="mt-4"><ProfileArtworkGenerator kind="avatar" currentAvatar={profile.avatar_url} onSave={handleAvatarUpdate} /></div>}
                </div>
              }

              {/* Left Column - Profile Info */}
              <div className="lg:col-span-2 space-y-6">
            {/* Status Message (own profile only) */}
            {isOwnProfile &&
                <CollapsibleProfileCard title="Status Message" headerClassName="bg-purple-100 dark:bg-[#050505] p-4">
                  <div className="text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-4">
                    <div className={cn(
                        "w-3 h-3 rounded-full",
                        profile?.status === 'online' && "bg-emerald-500",
                        profile?.status === 'focus' && "bg-amber-500",
                        profile?.status === 'dnd' && "bg-rose-500",
                        profile?.status === 'offline' && "bg-slate-400",
                        !profile?.status && "bg-slate-400"
                      )} />
                    <span className="text-sm font-medium">Status Message</span>
                  </div>
                  <div className="bg-purple-100 dark:bg-[#050505]">
                  <div className="flex gap-2">
                    <Input
                        placeholder="What's on your mind?"
                        value={profile?.status_message || ''}
                        maxLength={100}
                        onChange={async (e) => {
                          await updateMutation.mutateAsync({ status_message: e.target.value });
                        }}
                        className="flex-1 text-slate-900 dark:bg-[#0a0a0a] dark:text-white dark:border-[rgba(0,255,136,0.3)]" />

                  </div>
                  <p className="text-xs text-slate-500 mt-2 font-medium">This message shows when others hover over your avatar</p>
                </div>
              </CollapsibleProfileCard>
                }

            {/* Theme Customization (own profile only) */}
            {isOwnProfile &&
                <CollapsibleProfileCard title="Theme Customization" headerClassName="bg-purple-100 dark:bg-[#050505] p-4">
                <div className="bg-purple-100 dark:bg-[#050505] space-y-4">
                  <div>
                    <Label className="text-xs text-slate-800 dark:text-slate-400 font-medium">Theme</Label>
                    <Select
                        value={profile?.theme_preference || 'light'}
                        onValueChange={async (v) => {
                          try {
                            localStorage.setItem('theme', v);
                            document.documentElement.setAttribute('data-theme', v);
                          } catch {}
                          await updateMutation.mutateAsync({ theme_preference: v });
                        }}>

                      <SelectTrigger className="mt-1 text-slate-900 dark:bg-[#0a0a0a] dark:text-white dark:border-[rgba(0,255,136,0.3)]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="dark">Dark (Neon)</SelectItem>
                        <SelectItem value="hacker">Hacker (Matrix)</SelectItem>
                        <SelectItem value="custom">Custom Colors</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {profile?.theme_preference === 'custom' &&
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-xs text-slate-700 dark:text-slate-400">Primary</Label>
                        <div className="flex items-center gap-2 mt-1">
                          <Input
                            type="color"
                            className="h-8 w-12 p-0.5 cursor-pointer"
                            value={profile?.custom_theme_colors?.primary || '#7c3aed'}
                            onChange={async (e) => {
                              const colors = { ...(profile?.custom_theme_colors || {}), primary: e.target.value };
                              try {
                                localStorage.setItem('custom_primary', e.target.value);
                                document.documentElement.style.setProperty('--primary', e.target.value);
                              } catch {}
                              await updateMutation.mutateAsync({ custom_theme_colors: colors });
                            }} />

                          <span className="text-xs font-mono text-slate-500">{profile?.custom_theme_colors?.primary || '#7c3aed'}</span>
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs text-slate-700 dark:text-slate-400">Accent</Label>
                        <div className="flex items-center gap-2 mt-1">
                          <Input
                            type="color"
                            className="h-8 w-12 p-0.5 cursor-pointer"
                            value={profile?.custom_theme_colors?.accent || '#f59e0b'}
                            onChange={async (e) => {
                              const colors = { ...(profile?.custom_theme_colors || {}), accent: e.target.value };
                              try {
                                localStorage.setItem('custom_accent', e.target.value);
                                document.documentElement.style.setProperty('--accent', e.target.value);
                              } catch {}
                              await updateMutation.mutateAsync({ custom_theme_colors: colors });
                            }} />

                          <span className="text-xs font-mono text-slate-500">{profile?.custom_theme_colors?.accent || '#f59e0b'}</span>
                        </div>
                      </div>
                    </div>
                    }
                </div>
              </CollapsibleProfileCard>
                }

            {/* Show status message for other profiles */}
            {!isOwnProfile && profile?.status_message &&
                <Card>
                <CardContent className="bg-purple-100 dark:bg-[#050505] p-4">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                        "w-3 h-3 rounded-full shrink-0",
                        profile?.status === 'online' && "bg-emerald-500",
                        profile?.status === 'focus' && "bg-amber-500",
                        profile?.status === 'dnd' && "bg-rose-500",
                        profile?.status === 'offline' && "bg-slate-400",
                        !profile?.status && "bg-slate-400"
                      )} />
                    <p className="text-slate-700 dark:text-slate-300 italic">"{profile.status_message}"</p>
                  </div>
                </CardContent>
              </Card>
                }

            {/* Bio & Details */}
            <CollapsibleProfileCard title="About" icon={User} headerClassName="bg-purple-100 p-6">
                  <div data-tour-profile-editor={isEditing ? '' : undefined} className="bg-purple-100 dark:bg-[#050505] space-y-4">
                {isEditing ?
                    <>
                    <div>
                      <Label className="dark:text-slate-300">Display Name</Label>
                      <Input
                          value={editData.display_name}
                          onChange={(e) => setEditData({ ...editData, display_name: e.target.value })}
                          className="mt-2 dark:bg-[#0a0a0a] dark:text-white dark:border-[rgba(0,255,136,0.3)]" />

                    </div>
                    <div>
                      <Label className="dark:text-slate-300">Bio</Label>
                      <Textarea
                          value={editData.bio}
                          onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                          className="mt-2 min-h-24 dark:bg-[#0a0a0a] dark:text-white dark:border-[rgba(0,255,136,0.3)]" />

                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="dark:text-slate-300">Region</Label>
                        <Input
                            value={editData.region}
                            onChange={(e) => setEditData({ ...editData, region: e.target.value })}
                            className="mt-2 dark:bg-[#0a0a0a] dark:text-white dark:border-[rgba(0,255,136,0.3)]" />
                      </div>
                      <div>
                        <Label className="dark:text-slate-300">Timezone</Label>
                        <Input
                            value={editData.timezone}
                            onChange={(e) => setEditData({ ...editData, timezone: e.target.value })}
                            className="mt-2 dark:bg-[#0a0a0a] dark:text-white dark:border-[rgba(0,255,136,0.3)]" />
                      </div>
                    </div>
                    <div>
                      <Label className="dark:text-slate-300">Phone Number</Label>
                      <Input
                          value={editData.phone_number}
                          onChange={(e) => setEditData({ ...editData, phone_number: e.target.value })}
                          placeholder="+1 (555) 123-4567"
                          className="mt-2 dark:bg-[#0a0a0a] dark:text-white dark:border-[rgba(0,255,136,0.3)]" />
                    </div>
                    <Button
                        onClick={handleSave}
                        className="bg-violet-600 hover:bg-violet-700 rounded-xl gap-2"
                        disabled={updateMutation.isPending}>

                      <Save className="w-4 h-4" />
                      Save Changes
                    </Button>
                  </> :

                    <>
                          <p className="text-slate-700 font-medium">{profile?.bio || 'No bio yet'}</p>
                    <div className="flex flex-wrap gap-4 text-sm text-slate-500 dark:!text-[#b8b8b8]">
                      {profile?.region &&
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {profile.region}
                        </span>
                        }
                      {profile?.timezone &&
                        <span className="flex items-center gap-1">
                          <Globe className="w-4 h-4" />
                          {profile.timezone}
                        </span>
                        }
                      {profile?.created_date &&
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Joined {new Date(profile.created_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                        </span>
                        }
                    </div>
                  </>
                    }
              </div>
            </CollapsibleProfileCard>

            {/* Intentions */}
            <CollapsibleProfileCard 
              title="Intentions" 
              headerClassName="bg-purple-100 dark:bg-[#050505]"
              headerContent={isOwnProfile ? (
                      !editingIntentions ?
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-violet-600"
                        onClick={handleIntentionsEdit}>
                      <Edit className="w-4 h-4 mr-1" />
                      Edit
                    </Button> :
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingIntentions(false)}>
                          <X className="w-4 h-4 mr-1" />
                          Cancel
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-violet-600"
                          onClick={handleIntentionsSave}>
                          <Save className="w-4 h-4 mr-1" />
                          Save
                        </Button>
                      </div>
                      ) : null}
            >
                  <div className="bg-purple-100 dark:bg-[#050505] p-4 rounded-b-xl">
                {editingIntentions ?
                    <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input
                          placeholder="Add intention (e.g., service, healing, build)..."
                          value={newIntention}
                          onChange={(e) => setNewIntention(e.target.value)}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              addIntention();
                            }
                          }}
                          className="dark:bg-[#0a0a0a] dark:text-white dark:border-[rgba(0,255,136,0.3)]" />

                      <Button onClick={addIntention} variant="outline">Add</Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {intentionsData.map((intention, i) =>
                        <Badge key={i} className="bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300 gap-2 pr-1 capitalize">
                          {intention}
                          <button onClick={() => removeIntention(intention)} className="hover:bg-violet-200 dark:hover:bg-violet-800 rounded-full p-0.5">
                            <X className="w-3 h-3" />
                          </button>
                        </Badge>
                        )}
                    </div>
                  </div> :

                    <div className="flex flex-wrap gap-2">
                    {profile?.intentions?.map((intention, i) =>
                      <Badge key={i} className="bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-500/50 capitalize font-medium">
                        {intention}
                      </Badge>
                      )}
                    {(!profile?.intentions || profile.intentions.length === 0) &&
                      <p className="text-slate-500 dark:!text-[#a0a0a0]">No intentions set</p>
                      }
                  </div>
                    }
              </div>
            </CollapsibleProfileCard>

            {/* Testimonials */}
            <CollapsibleProfileCard title="Testimonials" icon={Star}>
              <div>
                {testimonials.length === 0 ?
                    <div className="text-center py-4">
                      <Star className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                      <p className="text-slate-500 mb-3">No testimonials yet</p>
                      <p className="text-xs text-slate-400 mb-4">Testimonials from collaborators help build your reputation</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => {
                          window.location.href = createPageUrl('Messages');
                        }}>

                        <MessageSquare className="w-4 h-4" />
                        Ask a Collaborator for Feedback
                      </Button>
                    </div> :

                    <div className="space-y-3">
                    {testimonials.map((t) =>
                      <div key={t.id} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <RankedAvatar src={t.from_avatar} name={t.from_name} userId={t.from_user_id} size={32} />
                            <div>
                              <p className="text-sm font-medium">{t.from_name}</p>
                              <div className="flex">
                                {[...Array(t.rating || 5)].map((_, i) =>
                                <span key={i} className="text-amber-400 text-sm">★</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-slate-400 hover:text-red-600"
                            onClick={() => deleteTestimonialMutation.mutate(t.id)}>

                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                        <p className="text-sm text-slate-600">{t.text}</p>
                        {t.context &&
                        <p className="text-xs text-slate-400 mt-2">{t.context}</p>
                        }
                      </div>
                      )}
                  </div>
                    }
              </div>
            </CollapsibleProfileCard>

            {/* Sigils - Large badge icons in a row (excluding affiliate badges) */}
            <CollapsibleProfileCard 
              title="Sigils" 
              icon={Award}
              headerContent={isOwnProfile && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-violet-600"
                      onClick={() => setBadgeGlossaryOpen(true)}>
                    View Glossary
                  </Button>
                    )}
            >
              {(() => {
                // Filter out affiliate badges - they are displayed separately in the Stats tab
                const affiliateBadgeTypes = ['bronze_affiliate', 'silver_affiliate', 'gold_affiliate', 'platinum_affiliate', 'diamond_affiliate'];
                const sigilBadges = profileBadges.filter(b => {
                  const badgeType = (b.badge_type || b.badge_code || '').toLowerCase();
                  return !affiliateBadgeTypes.some(aff => badgeType.includes(aff) || badgeType.includes('affiliate'));
                });
                
                return (
                  <div className="space-y-4">
                    {/* Badge placeholders row - always show 5 slots */}
                    <div>
                      <p className="text-xs text-slate-500 mb-2 font-medium">Featured Sigils</p>
                      <div className="flex flex-wrap gap-4 items-center">
                        {Array.from({ length: 5 }).map((_, idx) => {
                          const badge = sigilBadges[idx];
                          return badge ? (
                            <div key={badge.id} className="group relative cursor-pointer" title={badge.badge_type?.replace(/_/g, ' ')}>
                              {badge.image_url || badge.icon_url ? (
                                <img 
                                  src={badge.image_url || badge.icon_url} 
                                  alt={badge.badge_type || 'Badge'} 
                                  className="w-16 h-16 object-contain drop-shadow-md hover:scale-110 transition-transform"
                                  data-no-filter="true"
                                />
                              ) : (
                                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-xl font-bold shadow-md">
                                  {badge.badge_type?.[0]?.toUpperCase() || '★'}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div key={`empty-${idx}`} className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center border-2 border-dashed border-slate-300 dark:border-slate-600">
                              <Award className="w-8 h-8 text-slate-400" />
                            </div>
                          );
                        })}
                        {sigilBadges.length > 5 && (
                          <Button variant="ghost" size="sm" onClick={() => setBadgeGlossaryOpen(true)} className="text-violet-600">
                            +{sigilBadges.length - 5} more
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Sigils row - show all earned sigils with images */}
                    <div>
                      <p className="text-xs text-slate-500 mb-2 font-medium">Earned Sigils ({sigilBadges.length})</p>
                      <div className="flex flex-wrap gap-3 items-center">
                        {sigilBadges.length > 0 ? (
                          sigilBadges.slice(0, 12).map((badge) => (
                            <div key={badge.id} className="group relative cursor-pointer" title={badge.badge_type?.replace(/_/g, ' ')}>
                              {badge.image_url || badge.icon_url ? (
                                <img 
                                  src={badge.image_url || badge.icon_url} 
                                  alt={badge.badge_type || 'Badge'} 
                                  className="w-12 h-12 object-contain drop-shadow-sm hover:scale-110 transition-transform"
                                  data-no-filter="true"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                                  {badge.badge_type?.[0]?.toUpperCase() || '★'}
                                </div>
                              )}
                              <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap z-20">
                                {badge.badge_type?.replace(/_/g, ' ')}
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-slate-400 text-sm italic">No sigils earned yet</p>
                        )}
                        {sigilBadges.length > 12 && (
                          <Button variant="ghost" size="sm" onClick={() => setBadgeGlossaryOpen(true)} className="text-violet-600">
                            +{sigilBadges.length - 12} more
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </CollapsibleProfileCard>

            {/* Recent Badges - compact badge bar */}
            <CollapsibleProfileCard title="Recent Badges" icon={Medal}>
              <div>
                <BadgesBar badges={profileBadges} defaultIfEmpty={true} max={8} onMore={() => setBadgeGlossaryOpen(true)} />
              </div>
            </CollapsibleProfileCard>

            {/* Skills */}
            <CollapsibleProfileCard 
              title="Skills"
              headerContent={isOwnProfile && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-violet-600"
                      onClick={() => setSkillsPickerOpen(true)}>
                    <Plus className="w-4 h-4 mr-1" />
                    Add Skills
                  </Button>
                    )}
            >
                  <div>
                  <div className="space-y-3">
                  {skills.filter((s) => s.type === 'offer').length > 0 &&
                      <div>
                      <p className="text-xs text-slate-500 mb-2">I Offer</p>
                      <div className="flex flex-wrap gap-2">
                        {skills.filter((s) => s.type === 'offer').map((skill) =>
                          <Badge key={skill.id} className="bg-violet-100 text-violet-700">
                            {skill.skill_name}
                            <span className="ml-1 text-amber-600">
                              {'★'.repeat(skill.proficiency || 3)}
                            </span>
                          </Badge>
                          )}
                      </div>
                    </div>
                      }
                  {skills.filter((s) => s.type === 'seek').length > 0 &&
                      <div>
                      <p className="text-xs text-slate-500 mb-2">I Seek</p>
                      <div className="flex flex-wrap gap-2">
                        {skills.filter((s) => s.type === 'seek').map((skill) =>
                          <Badge key={skill.id} className="bg-blue-100 text-blue-700">
                            {skill.skill_name}
                          </Badge>
                          )}
                      </div>
                    </div>
                      }
                  {skills.length === 0 &&
                      <p className="text-slate-400">No skills added yet</p>
                      }
                  </div>
                  </div>
            </CollapsibleProfileCard>
                  <PortfolioSection profile={profile} currentUser={currentUser} />
                  <EndorsementsSection profile={profile} currentUser={currentUser} />

                  {/* File Storage Section */}
                  <FileStorageSection userId={profile?.user_id} isOwnProfile={isOwnProfile} />

                  {/* Social Links Editor - Own Profile Only */}
                  {isOwnProfile && (
                editingSocialLinks ?
                <SocialLinksEditor
                  profile={profile}
                  onSave={async (data) => {
                    await updateMutation.mutateAsync(data);
                    setEditingSocialLinks(false);
                  }}
                  onCancel={() => setEditingSocialLinks(false)} /> :


                <CollapsibleProfileCard 
                  title="Social Links & Website"
                  headerContent={
                    <Button variant="ghost" size="sm" className="text-violet-600" onClick={() => setEditingSocialLinks(true)}>
                      <Edit className="w-4 h-4 mr-1" /> Edit
                    </Button>
                  }
                >
                        <div>
                          {profile?.social_links && Object.values(profile.social_links).some((v) => v) ?
                    <SocialLinksDisplay socialLinks={profile.social_links} /> :

                    <p className="text-slate-400 text-sm">No social links added yet</p>
                    }
                        </div>
                      </CollapsibleProfileCard>)

                }

                  {/* Detailed Bio Editor - Own Profile Only */}
                  {isOwnProfile && (
                editingBio ?
                <DetailedBioEditor
                  profile={profile}
                  onSave={async (data) => {
                    await updateMutation.mutateAsync(data);
                    setEditingBio(false);
                  }}
                  onCancel={() => setEditingBio(false)} /> :


                <CollapsibleProfileCard 
                  title="Detailed Bio"
                  headerContent={
                    <Button variant="ghost" size="sm" className="text-violet-600" onClick={() => setEditingBio(true)}>
                      <Edit className="w-4 h-4 mr-1" /> Edit
                    </Button>
                  }
                >
                        <div>
                          {profile?.detailed_bio ?
                    <p className="text-slate-700 whitespace-pre-wrap">{profile.detailed_bio}</p> :

                    <p className="text-slate-400 text-sm">Add a detailed about section to tell your story</p>
                    }
                        </div>
                      </CollapsibleProfileCard>)

                }

                  {/* Show detailed bio for other profiles */}
                  {!isOwnProfile && profile?.detailed_bio &&
                <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">About</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-slate-700 whitespace-pre-wrap">{profile.detailed_bio}</p>
                      </CardContent>
                    </Card>
                }
                  </div>
                  </div>
                  </TabsContent>

          {isOwnProfile && <>
            <TabsContent value="linktree" forceMount className="data-[state=inactive]:hidden">
              {linkTreeVisited && <LinkTreeEditorPanel embedded />}
            </TabsContent>
            <TabsContent value="digital-card">
              {rawProfile?.id && currentUser?.id ? <DigitalCardArtworkTab key={rawProfile.id} profile={rawProfile} userId={currentUser.id} onAvatarUpdate={handleAvatarUpdate} /> : <p>Set up your profile to create a Digital Contact Card.</p>}
            </TabsContent>
          </>}

                  {/* Showcase Tab */}
                  <TabsContent value="showcase" className="space-y-6">
                    <FeaturedShowcase
              profile={profile}
              isOwnProfile={isOwnProfile}
              onUpdate={async (data) => {
                await updateMutation.mutateAsync(data);
              }} />

                  </TabsContent>

          {isOwnProfile && (
            <TabsContent value="onboarding" className="space-y-6">
              <OnboardingDataEditor
                profile={profile}
                desires={desires}
                hopes={hopes}
                intentions={intentions} />

              <ConnectionPreferencesEditor profile={profile} />
            </TabsContent>
          )}

          {isOwnProfile && (
            <TabsContent value="metrics" className="space-y-6">
              <ProfileMetrics profile={profile} />
            </TabsContent>
          )}

          <TabsContent value="spiritual" className="space-y-6">
            {isOwnProfile && editingSpiritualProfile ?
            <SpiritualProfileEditor
              profile={profile}
              onSave={handleSpiritualProfileSave}
              onCancel={() => setEditingSpiritualProfile(false)} /> :


            <div>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Spiritual Profile</h2>
                    <p className="text-slate-500 mt-1">{isOwnProfile ? 'Your mystical identifiers and practices' : 'Mystical identifiers and practices'}</p>
                  </div>
                  {isOwnProfile && (
                    <Button
                    onClick={() => setEditingSpiritualProfile(true)}
                    className="bg-violet-600 hover:bg-violet-700 gap-2">

                      <Edit className="w-4 h-4" />
                      Edit Spiritual Profile
                    </Button>
                  )}
                </div>

                {/* Mystical Profile */}
                {isOwnProfile && editingMysticalProfile ?
              <MysticalProfileEditor
                profile={profile}
                onSave={handleMysticalProfileSave}
                onCancel={() => setEditingMysticalProfile(false)} /> :


              <Card id="mystical-profile" className="scroll-mt-32">
                    <CardHeader className="flex items-center justify-between">
                      <CardTitle className="text-base">Mystical Profile</CardTitle>
                      {isOwnProfile && (
                        <Button
                      variant="ghost"
                      size="sm"
                      className="text-violet-600"
                      onClick={() => setEditingMysticalProfile(true)}>

                          Edit
                        </Button>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-slate-500">Mystical ID</span>
                          <div className="font-medium text-slate-900">{profile?.mystical_identifier || 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Birthday</span>
                          <div className="font-medium text-slate-900">{profile?.birthday || 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Sun Sign</span>
                          <div className="font-medium text-slate-900">{profile?.astrological_sign || 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Rising</span>
                          <div className="font-medium text-slate-900">{profile?.rising_sign || 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Moon</span>
                          <div className="font-medium text-slate-900">{profile?.moon_sign || 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Life Path</span>
                          <div className="font-medium text-slate-900">{profile?.numerology_life_path ?? 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Destiny (Expression)</span>
                          <div className="font-medium text-slate-900">{profile?.numerology_destiny ?? 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Soul Urge</span>
                          <div className="font-medium text-slate-900">{profile?.numerology_soul_urge ?? 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Personality</span>
                          <div className="font-medium text-slate-900">{profile?.numerology_personality ?? 'Not set'}</div>
                        </div>
                        <div>
                          <span className="text-slate-500">Tarot Birth Card</span>
                          <div className="font-medium text-slate-900">{[profile?.birth_card, profile?.birth_card_2].filter(card => card && !getDestinyCardMeaning(card)).join(' · ') || 'Not set'}</div>
                        </div>
                        <DestinyCardReadings profile={profile} showEmpty={isOwnProfile} className="sm:col-span-2" />
                        <div>
                          <span className="text-slate-500">Human Design</span>
                          <div className="font-medium text-slate-900 capitalize flex items-center gap-2">
                            {profile?.human_design_type?.replace(/_/g, ' ') || 'Not set'}
                            {isOwnProfile && (
                              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-violet-600 hover:text-violet-700" onClick={() => setEditingMysticalProfile(true)}>
                                Edit
                              </Button>
                            )}
                          </div>
                          {profile?.human_design_image_url && (
                            <img
                              src={profile.human_design_image_url}
                              alt="Human Design Chart"
                              className="mt-2 w-full max-w-xs rounded-lg border border-slate-200 object-contain cursor-pointer hover:opacity-90 transition-opacity"
                              onClick={() => window.dispatchEvent(new CustomEvent('openGlobalPhotoViewer', { detail: { images: [profile.human_design_image_url], startIndex: 0 } }))}
                              data-no-filter="true"
                            />
                          )}
                        </div>
                        <div>
                          <span className="text-slate-500">Enneagram</span>
                          <div className="font-medium text-slate-900 flex items-center gap-2">
                            {profile?.enneagram_type ? `Type ${profile.enneagram_type}` : 'Not set'}
                            {isOwnProfile && (
                              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-violet-600 hover:text-violet-700" onClick={() => setEditingMysticalProfile(true)}>
                                Edit
                              </Button>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-500">MBTI Type</span>
                          <div className="font-medium text-slate-900 flex items-center gap-2">
                            {profile?.mbti_type || 'Not set'}
                            {isOwnProfile && (
                              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-violet-600 hover:text-violet-700" onClick={() => setMbtiRetakeOpen(true)}>
                                {profile?.mbti_type ? 'Retake' : 'Take Test'}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
              }

                <div className="grid gap-6">
                  {/* Spiritual Practices */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Spiritual Practices</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {profile?.spiritual_practices?.length > 0 ?
                    <>
                          <div className="flex flex-wrap gap-2 mb-3">
                            {profile.spiritual_practices.map((practice, i) =>
                        <Badge key={i} className="bg-purple-100 text-purple-700 capitalize">
                                {practice.replace(/_/g, ' ')}
                              </Badge>
                        )}
                          </div>
                          {profile?.practices_description &&
                      <p className="text-sm text-slate-600 mt-3">{profile.practices_description}</p>
                      }
                        </> :

                    <p className="text-slate-400">No practices selected</p>
                    }
                    </CardContent>
                  </Card>

                  {/* Lineage / Tradition */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Lineage / Tradition</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {profile?.lineage_tradition ?
                    <>
                          <Badge className="bg-blue-100 text-blue-700 capitalize mb-2">
                            {profile.lineage_tradition.replace(/_/g, ' ')}
                          </Badge>
                          {profile?.lineage_custom &&
                      <p className="text-sm text-slate-600 mt-2">{profile.lineage_custom}</p>
                      }
                        </> :

                    <p className="text-slate-400">No tradition specified</p>
                    }
                    </CardContent>
                  </Card>

                  {/* Symbolic Groups */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Symbolic Groups</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {profile?.symbolic_groups?.length > 0 ?
                    <div className="flex flex-wrap gap-2">
                          {profile.symbolic_groups.map((group, i) =>
                      <Badge key={i} className="bg-amber-100 text-amber-700 capitalize">
                              {group === '144000' ? '144,000' : group.replace(/_/g, ' ')}
                            </Badge>
                      )}
                        </div> :

                    <p className="text-slate-400">No groups selected</p>
                    }
                    </CardContent>
                  </Card>

                  {/* Consciousness Orientation */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Consciousness Orientation</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {profile?.consciousness_orientation?.length > 0 ?
                    <div className="flex flex-wrap gap-2">
                          {profile.consciousness_orientation.map((orientation, i) =>
                      <Badge key={i} className="bg-emerald-100 text-emerald-700 capitalize">
                              {orientation.replace(/_/g, ' ')}
                            </Badge>
                      )}
                        </div> :

                    <p className="text-slate-400">No orientation selected</p>
                    }
                    </CardContent>
                  </Card>
                </div>
              </div>
            }
          </TabsContent>

          {isOwnProfile && showDatingTab &&
          <TabsContent value="dating" className="space-y-6">
              <Step7Dating
              data={datingData || {}}
              onChange={setDatingData}
              onComplete={async (data) => {
                const payload = {
                  relationship_status: data.relationship_status,
                  relationship_type_seeking: data.relationship_type_seeking,
                  dating_preferences: data.dating_preferences,
                  qualities_seeking: data.qualities_seeking,
                  qualities_providing: data.qualities_providing
                };
                await updateMutation.mutateAsync(payload);
              }} />

            </TabsContent>
          }

          <TabsContent value="stats" className="space-y-6">
            {/* Influence Rating - Full Width */}
            <InfluenceRatingVisualizer userId={profile?.user_id} profile={profile} />

            {/* Mission Milestone Tracker */}
            <MilestoneProgressTracker profile={profile} />

            {/* Reputation Activity Breakdown */}
            <ReputationActivityBreakdown userId={profile?.user_id} profile={profile} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Right Column - Stats */}
              <div className="space-y-6">
                <TrustScoreCard userId={profile?.user_id} />
                <ReputationScoresCard userId={profile?.user_id} />
            {/* Rank Progress with Badge */}
            <Card>
              <CardContent className="pt-6 text-center">
                <div className="flex flex-col items-center mb-4">
                  <ProfileRankBadge rank={rpInfo} points={rpPoints} size={80} className="mb-2" />
                  <RPRing rpPoints={rpPoints} className="mx-auto" />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <h3 className="text-xl font-bold text-slate-900 capitalize">{rpInfo.title}</h3>
                  <AscensionLadderPopover />
                </div>
                <p className="text-sm text-slate-500 mt-1">
                  {rpInfo.nextMin ? `${rpInfo.nextMin - rpPoints} RP to next rank (${rpInfo.nextTitle})` : 'Max rank'}
                </p>
              </CardContent>
            </Card>

            {/* Affiliate Tier Badge */}
            <Card>
              <CardContent className="pt-6 text-center">
                <div className="flex flex-col items-center mb-4">
                  <AffiliateBadge tier={affiliateTier} size={80} className="mb-2 drop-shadow-lg" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 capitalize">{affiliateTier} Affiliate</h3>
                <p className="text-sm text-slate-500 mt-1">
                  {affiliatePaidCount} paid referrals
                </p>
                {affiliateTier === 'bronze' && affiliatePaidCount < 5 &&
                    <p className="text-xs text-amber-600 mt-2">{5 - affiliatePaidCount} more to Silver</p>
                    }
                {affiliateTier === 'silver' && affiliatePaidCount < 20 &&
                    <p className="text-xs text-amber-600 mt-2">{20 - affiliatePaidCount} more to Gold</p>
                    }
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-3">
              <MetricTile
                    label="GGG"
                    value={profile?.ggg_balance?.toLocaleString() || "0"}
                    icon={Coins}
                    color="amber"
                    size="compact" />

              <MetricTile
                    label="Reach"
                    value={profile?.reach_score || 0}
                    icon={TrendingUp}
                    color="violet"
                    size="compact" />

              <MetricTile
                    label="Followers"
                    value={profile?.follower_count || 0}
                    icon={Users}
                    color="blue"
                    size="compact" />

              <MetricTile
                    label="Meetings"
                    value={profile?.meetings_completed || 0}
                    icon={Calendar}
                    color="emerald"
                    size="compact" />

            </div>

            {/* Values */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Values</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {profile?.values_tags?.map((value, i) =>
                      <Badge key={i} className="bg-emerald-100 text-emerald-700 capitalize">
                      {value}
                    </Badge>
                      )}
                </div>
              </CardContent>
            </Card>
              </div>
            </div>
          </TabsContent>

          {isOwnProfile && (
            <TabsContent value="trust-network" className="space-y-6">
              <TrustNetworkGraph 
                userId={profile?.user_id} 
                profile={profile}
              />
            </TabsContent>
          )}

          <TabsContent value="roles" className="space-y-6">
            <UserRolesPanel profile={profile} />

            {/* Quick view of current active roles */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Current Roles</CardTitle>
              </CardHeader>
              <CardContent>
                {activeRoles?.length ?
                <div className="flex flex-wrap gap-2">
                    {activeRoles.map((r) =>
                  <Badge key={r.id} variant="secondary" className="capitalize">
                        {ROLE_LABELS[r.role_code] || r.role_code.replace(/_/g, ' ')}
                      </Badge>
                  )}
                  </div> :

                <p className="text-slate-400 text-sm">No active roles assigned</p>
                }
              </CardContent>
            </Card>
          </TabsContent>

           {/* Monetization Tab */}
           {isOwnProfile &&
          <TabsContent value="monetization" className="space-y-6">
               <CreatorMonetizationTab profile={profile} />
             </TabsContent>
          }

          {/* Privacy & Opt-Out Tab */}
          {isOwnProfile &&
          <TabsContent value="privacy" className="space-y-6">
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <OptOutSettings profile={profile} />
                 <PerformanceScoreCard profile={profile} showDetailed={true} />
               </div>
             </TabsContent>
          }

          {isOwnProfile && (
            <TabsContent value="journal" className="space-y-6">
              <JournalTab profile={profile} />
            </TabsContent>
          )}

          <TabsContent value="bank" className="space-y-6">
            <GaiaBankTab />
          </TabsContent>

          {isOwnProfile && (
            <TabsContent value="deals" className="space-y-6">
              <DealsTab currentUser={currentUser} profile={profile} />
            </TabsContent>
          )}

          {isOwnProfile && (
            <TabsContent value="projects" className="space-y-6">
              <ProjectsTab currentUser={currentUser} profile={profile} />
            </TabsContent>
          )}

          {isOwnProfile && (
            <TabsContent value="analytics" className="space-y-6">
              <PersonalAnalyticsDashboard profile={profile} />
            </TabsContent>
          )}

          {isOwnProfile && (
            <TabsContent value="144k" className="space-y-6">
              <Leader144KProgress profile={profile} />
            </TabsContent>
          )}

          {isOwnProfile && (
            <TabsContent value="crm" className="space-y-6">
              <MyContactsTab currentUser={currentUser} profile={profile} />
            </TabsContent>
          )}

          {isOwnProfile && (
            <TabsContent value="missions" className="space-y-6">
              <MissionDashboardTab currentUser={currentUser} profile={profile} />
            </TabsContent>
          )}
          {isOwnProfile && (
            <TabsContent value="mission-grid">
              <MissionGridLauncher />
            </TabsContent>
          )}
          {isOwnProfile && (
            <TabsContent value="impact" className="space-y-6">
              <ImpactDashboardTab currentUser={currentUser} profile={profile} />
            </TabsContent>
          )}
          {isOwnProfile && (
            <TabsContent value="booking" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-violet-500" />
                    Open Call Times
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <AvailabilitySettings />
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {isOwnProfile && (
            <TabsContent value="friends" className="space-y-6">
              {/* Friend Requests - only show on own profile */}
              <FriendRequestsPanel currentUser={currentUser} />

              {/* Friends List */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-violet-500" />
                    Friends
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <FriendsList userId={profile?.user_id} />
                </CardContent>
              </Card>

              {/* Followers - People who follow you */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-500" />
                    Followers ({followers.length})
                    <span className="text-xs font-normal text-slate-500 ml-2">People who follow you</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {followers.length > 0 ?
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {followers.map((follow) =>
                    <div
                      key={follow.id}
                      className="flex flex-col items-center gap-2 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                      data-user-id={follow.follower_id}>

                          <RankedAvatar src={follow.follower_avatar} name={follow.follower_name} userId={follow.follower_id} size={48} />
                          <p className="text-sm font-medium text-slate-900 text-center line-clamp-1">
                            {follow.follower_name}
                          </p>
                        </div>
                    )}
                    </div> :

                  <p className="text-slate-400 text-sm text-center py-4">No followers yet</p>
                  }
                </CardContent>
              </Card>

              {/* Following - People you follow */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-rose-500" />
                    Following ({following.length})
                    <span className="text-xs font-normal text-slate-500 ml-2">People you follow</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {following.length > 0 ?
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {following.map((follow) =>
                    <div
                      key={follow.id}
                      className="flex flex-col items-center gap-2 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors relative group">

                          <div
                        className="cursor-pointer"
                        data-user-id={follow.following_id}>

                            <RankedAvatar src={follow.following_avatar} name={follow.following_name} userId={follow.following_id} size={48} />
                          </div>
                          <p
                        className="text-sm font-medium text-slate-900 text-center line-clamp-1 cursor-pointer"
                        data-user-id={follow.following_id}>

                            {follow.following_name}
                          </p>
                          <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        onClick={() => unfollowMutation.mutate(follow.id)}>

                            Unfollow
                          </Button>
                        </div>
                    )}
                    </div> :

                  <p className="text-slate-400 text-sm text-center py-4">Not following anyone yet</p>
                  }
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        {/* Skills Picker Modal */}
        <SkillsPicker
          open={skillsPickerOpen}
          onClose={() => setSkillsPickerOpen(false)}
          userId={profile?.user_id} />

      </div>
      <BadgesGlossaryModal open={badgeGlossaryOpen} onOpenChange={setBadgeGlossaryOpen} />
      <BusinessCardDialog open={businessCardOpen} onOpenChange={setBusinessCardOpen} profile={profile} />
      {/* MBTI Retake Dialog */}
      <Dialog open={mbtiRetakeOpen} onOpenChange={setMbtiRetakeOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
          <MBTIAssessment
            profile={profile}
            onComplete={(result) => {
              setMbtiRetakeOpen(false);
              queryClient.invalidateQueries({ queryKey: ['userProfile'] });
              queryClient.invalidateQueries({ queryKey: ['myProfile'] });
            }}
            onSkip={() => setMbtiRetakeOpen(false)}
          />
        </DialogContent>
      </Dialog>
      <PhotoViewer
        open={viewerOpen}
        images={[...new Set([avatarImage, ...(profile?.gallery_images || [])].filter(Boolean))].slice(0, 5)}
        startIndex={0}
        onClose={() => setViewerOpen(false)} />

    </div>);

}