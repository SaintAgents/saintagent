import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { createPageUrl } from '@/utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem } from
"@/components/ui/select";
import {
  ShoppingBag,
  Search,
  Plus,
  Filter,
  Grid3X3,
  List,
  Package,
  Repeat,
  X } from
"lucide-react";

import ListingCard from '@/components/hud/ListingCard';
import CreateListingModal from '@/components/marketplace/CreateListingModal';
import DigitalProductsTab from '@/components/marketplace/DigitalProductsTab';
import RecurringBookingsManager from '@/components/marketplace/RecurringBookingsManager';
import EarningsMatrixModal from '@/components/earnings/EarningsMatrixModal';
import BookingRequestModal from '@/components/matches/BookingRequestModal';
import BackButton from '@/components/hud/BackButton';
import ForwardButton from '@/components/hud/ForwardButton';
import { HeroGalleryTrigger } from '@/components/hud/HeroGalleryViewer';

const MARKETPLACE_HERO_IMAGE = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/7fc6cc632_mp2.png";

export default function Marketplace() {
  // Track visit for quest system
  React.useEffect(() => { try { localStorage.setItem('quest_visited_marketplace', '1'); } catch {} }, []);

  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).has('create') ? 'browse' : 'digital');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [createOpen, setCreateOpen] = useState(() => new URLSearchParams(window.location.search).get('create') === 'opportunity');
  const [showFilters, setShowFilters] = useState(false);
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [deliveryFilter, setDeliveryFilter] = useState('all');
  const [skillFilter, setSkillFilter] = useState('all');
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: listings = [], isLoading } = useQuery({
    queryKey: ['listings'],
    queryFn: () => base44.entities.Listing.list('-created_date', 50),
    staleTime: 2 * 60 * 1000,
  });
  const queryClient = useQueryClient();

  // Extract unique skills from all listings for the filter
  const allSkills = React.useMemo(() => {
    const skillSet = new Set();
    listings.forEach(l => {
      (l.skills || []).forEach(s => skillSet.add(s));
    });
    return Array.from(skillSet).sort();
  }, [listings]);

  const filteredListings = listings.filter((l) => {
    // Only show active listings (allow if status is undefined/null or 'active')
    if (l.status && l.status !== 'active') return false;
    const matchesSearch = !searchQuery ||
    l.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (l.skills || []).some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = tab === 'offers' ? l.listing_type === 'offer' : tab === 'requests' ? l.listing_type === 'request' : true;
    const matchesCategory = categoryFilter === 'all' || l.category === categoryFilter;
    const matchesDelivery = deliveryFilter === 'all' || l.delivery_mode === deliveryFilter;
    const matchesSkill = skillFilter === 'all' || (l.skills || []).includes(skillFilter);
    return matchesSearch && matchesType && matchesCategory && matchesDelivery && matchesSkill;
  });

  const handleAction = async (action, listing) => {
    if (action === 'book') {
      if (!currentUser) return;
      setSelectedListing(listing);
      setBookingModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 dark:bg-transparent dark:bg-none dark:from-transparent dark:via-transparent dark:to-transparent relative">
      {/* Hero Section */}
      <div className="page-hero relative h-48 md:h-56 overflow-hidden">
        <img
          src={MARKETPLACE_HERO_IMAGE}
          alt="Marketplace"
          className="hero-image w-full h-full object-cover"
          style={{ filter: 'none', WebkitFilter: 'none', opacity: 1, display: 'block', visibility: 'visible' }}
          data-no-filter="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent" />
        <HeroGalleryTrigger startIndex={4} className="absolute bottom-4 left-4 text-white/80 !p-1 [&_svg]:w-3 [&_svg]:h-3 z-10" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 hero-content">
          <div className="flex items-center gap-2 mb-2">
            <BackButton className="text-white/80 hover:text-white" />
            <ShoppingBag className="w-7 h-7 text-emerald-400" />
            <h1 className="text-3xl md:text-4xl font-bold text-white drop-shadow-lg">
              Marketplace
            </h1>
            <ForwardButton className="text-white/80 hover:text-white" />
          </div>
          <div className="p-4 rounded-2xl bg-black/[0.04] backdrop-blur-sm border border-white/20 mt-4">
            <p className="text-white/80 text-base tracking-wider">Shop products, propose a barter, or book a service</p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Button data-tour-create-listing className="rounded-xl bg-violet-600 hover:bg-violet-700 gap-2" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              Create Listing
            </Button>
            <Button variant="outline" className="bg-white/10 text-white border-white/30 hover:bg-white/20 px-4 py-2 text-sm font-medium rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors h-9" onClick={() => setMatrixOpen(true)}>
              Earnings Matrix
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 pt-6 relative z-[5]">
        <Button asChild variant="outline" className="mb-4"><Link to="/TimeBank">Time Bank</Link></Button>

        {/* Search & Filters - hidden on digital/recurring tabs */}
        {tab !== 'digital' && tab !== 'recurring' && <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search listings..."
              className="pl-12 pr-10 h-12 rounded-xl bg-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)} />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Button variant="outline" className="bg-slate-50 text-stone-950 px-4 py-2 text-sm font-medium rounded-xl inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 border border-input shadow-sm hover:bg-accent hover:text-accent-foreground h-12 gap-2" onClick={() => setShowFilters((v) => !v)}>
            <Filter className="w-4 h-4" />
            Filters
          </Button>
          <div className="flex items-center bg-white rounded-xl border p-1">
            <Button
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="icon" className="bg-secondary text-slate-50 text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 shadow-sm hover:bg-secondary/80 h-9 w-9"

              onClick={() => setViewMode('grid')}>

              <Grid3X3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'secondary' : 'ghost'}
              size="icon"
              className="rounded-lg"
              onClick={() => setViewMode('list')}>

              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>}

        {showFilters && tab !== 'digital' && tab !== 'recurring' &&
        <div className="mb-6 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-slate-500">Category</label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="mt-1 bg-white">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="mentorship">Mentorship</SelectItem>
                  <SelectItem value="session">Session</SelectItem>
                  <SelectItem value="course">Course</SelectItem>
                  <SelectItem value="consulting">Consulting</SelectItem>
                  <SelectItem value="healing">Healing</SelectItem>
                  <SelectItem value="mutual_aid">Mutual Aid</SelectItem>
                  <SelectItem value="collaboration">Collaboration</SelectItem>
                  <SelectItem value="strategy">Strategy</SelectItem>
                  <SelectItem value="legal">Legal Structuring</SelectItem>
                  <SelectItem value="ai_prompts">AI Prompt Engineering</SelectItem>
                  <SelectItem value="web_dev">Web Development</SelectItem>
                  <SelectItem value="design">Design</SelectItem>
                  <SelectItem value="governance">Governance Advisory</SelectItem>
                  <SelectItem value="finance">Finance Consulting</SelectItem>
                  <SelectItem value="digital_rights">Digital Rights</SelectItem>
                  <SelectItem value="writing">Writing</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-slate-500">Skill</label>
              <Select value={skillFilter} onValueChange={setSkillFilter}>
                <SelectTrigger className="mt-1 bg-white">
                  <SelectValue placeholder="All Skills" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Skills</SelectItem>
                  {allSkills.map(skill => (
                    <SelectItem key={skill} value={skill}>{skill}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-slate-500">Delivery</label>
              <Select value={deliveryFilter} onValueChange={setDeliveryFilter}>
                <SelectTrigger className="mt-1 bg-white">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="in-person">In-person</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        }
        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} className="mb-6">
          <TabsList className="w-full grid grid-cols-5 h-11 bg-white rounded-xl border">
            <TabsTrigger value="digital" className="rounded-lg gap-1.5">
              <Package className="hidden sm:block w-3.5 h-3.5" />
              Products
            </TabsTrigger>
            <TabsTrigger value="browse" className="rounded-lg">
              Services
            </TabsTrigger>
            <TabsTrigger value="offers" className="rounded-lg">
              Offers ({listings.filter((l) => l.listing_type === 'offer').length})
            </TabsTrigger>
            <TabsTrigger value="requests" className="rounded-lg">
              Requests ({listings.filter((l) => l.listing_type === 'request').length})
            </TabsTrigger>
            <TabsTrigger value="recurring" className="rounded-lg gap-1.5">
              <Repeat className="w-3.5 h-3.5" />
              Recurring
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Digital Products Tab Content */}
        {tab === 'digital' && <DigitalProductsTab />}

        {/* Recurring Bookings Tab */}
        {tab === 'recurring' && <RecurringBookingsManager />}

        {/* Listings Grid */}
        {tab === 'digital' || tab === 'recurring' ? null : isLoading ?
        <div className={cn(
          "gap-6",
          viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "space-y-4"
        )}>
            {[1, 2, 3, 4, 5, 6].map((i) =>
          <div key={i} className="h-72 bg-white rounded-xl animate-pulse" />
          )}
          </div> :
        filteredListings.length === 0 ?
        <div className="text-center py-16">
            <ShoppingBag className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 mb-2">No listings found</h3>
            <p className="text-slate-500 mb-6">Be the first to create an offer or request</p>
            <Button className="rounded-xl bg-violet-600 hover:bg-violet-700" onClick={() => setCreateOpen(true)}>
              Create Listing
            </Button>
          </div> :

        <div className={cn(
          "gap-6",
          viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "space-y-4"
        )}>
            {filteredListings.map((listing) =>
          <ListingCard
            key={listing.id}
            listing={listing}
            onAction={handleAction} />

          )}
          </div>
        }
      <EarningsMatrixModal open={matrixOpen} onOpenChange={setMatrixOpen} />

      <CreateListingModal
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreate={async (data) => {
            if (!currentUser) return;
            // If posting as a business entity, look up entity details
            let entityFields = {};
            if (data.postAsEntityId) {
              const entities = await base44.entities.BusinessEntity5D.filter({ id: data.postAsEntityId });
              const entity = entities?.[0];
              if (entity) {
                entityFields = {
                  entity_id: entity.id,
                  entity_name: entity.name,
                  entity_logo: entity.logo_url || ''
                };
              }
            }
            await base44.entities.Listing.create({
              owner_id: currentUser.email,
              owner_name: currentUser.full_name,
              owner_avatar: undefined,
              ...entityFields,
              listing_type: data.listing_type || 'offer',
              category: data.category || 'session',
              title: data.title,
              description: data.description || '',
              price_amount: data.is_free ? 0 : Number(data.price_amount || 0),
              price_ggg: Number(data.price_ggg || 0),
              time_credits: Number(data.time_credits || 0),
              payment_type: data.payment_type || 'fiat',
              is_free: !!data.is_free,
              duration_minutes: Number(data.duration_minutes || 60),
              delivery_mode: data.delivery_mode || 'online',
              delivery_days: Number(data.delivery_days || 7),
              revisions_included: Number(data.revisions_included || 1),
              skills: data.skills || [],
              status: 'active',
              image_url: data.image_url || undefined,
              recurring_available: !!data.recurring_available
            });
            queryClient.invalidateQueries({ queryKey: ['listings'] });
            queryClient.invalidateQueries({ queryKey: ['global-opportunities'] });
            setCreateOpen(false);
            }} />

      {/* Booking Request Modal */}
      <BookingRequestModal
        open={bookingModalOpen}
        onOpenChange={setBookingModalOpen}
        targetUser={selectedListing ? {
          id: selectedListing.owner_id,
          email: selectedListing.owner_id,
          name: selectedListing.owner_name,
          avatar: selectedListing.owner_avatar
        } : null}
        listing={selectedListing}
      />
            </div>
            </div>
            );

}