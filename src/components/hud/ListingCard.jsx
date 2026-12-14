import React from 'react';
import RecordKeepActions from '@/components/watch/RecordKeepActions';
import { deepDiveTarget } from '@/components/deepdive/deepDiveTargets';
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Star, 
  Clock, 
  Video, 
  MapPin, 
  Eye,
  MessageCircle,
  TrendingUp,
  MoreHorizontal,
  Zap,
  Pause,
  Play,
  Edit,
  Coins,
  Repeat
} from "lucide-react";
import { createPageUrl } from '@/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SellerStatsBar } from '@/components/marketplace/SellerBadge';


const getCategoryImage = (category) => {
  const images = {
    mentorship: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/c9e152cd0_Screenshot2026-01-07113234.png', // 1:1 Spiritual Counseling
    course: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/c94d717d0_Screenshot2026-01-07114020.png', // Golden Stairway
    session: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/f6edf3f1b_Screenshot2026-01-07113226.png', // Quantum Energy Healing
    consulting: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/f493f18a9_Screenshot2026-01-07113306.png', // Conscious Business Architecture
    healing: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/de12002a0_Screenshot2026-01-07113248.png', // 1:1 Spiritual Group Session
    mutual_aid: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/f5aee40a5_Screenshot2026-01-07113253.png', // Dreamscape Analysis Faces
    collaboration: 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/fc40a031d_Screenshot2026-01-07113312.png', // Community Architecture & Circle Design
  };
  return images[category] || 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/7971eb7ff_Screenshot2026-01-07113242.png'; // Dreamscape Analysis default
};

export default function ListingCard({ listing, onAction, isOwner = false }) {
  const categoryColors = {
    mentorship: "bg-violet-100 text-violet-700",
    course: "bg-blue-100 text-blue-700",
    session: "bg-emerald-100 text-emerald-700",
    consulting: "bg-amber-100 text-amber-700",
    healing: "bg-rose-100 text-rose-700",
    mutual_aid: "bg-pink-100 text-pink-700",
    collaboration: "bg-cyan-100 text-cyan-700",
    strategy: "bg-indigo-100 text-indigo-700",
    legal: "bg-slate-100 text-slate-700",
    ai_prompts: "bg-purple-100 text-purple-700",
    web_dev: "bg-sky-100 text-sky-700",
    design: "bg-fuchsia-100 text-fuchsia-700",
    governance: "bg-teal-100 text-teal-700",
    finance: "bg-green-100 text-green-700",
    digital_rights: "bg-orange-100 text-orange-700",
    writing: "bg-lime-100 text-lime-700",
  };

  const deliveryIcons = {
    online: Video,
    "in-person": MapPin,
    hybrid: Video,
  };

  const DeliveryIcon = deliveryIcons[listing.delivery_mode] || Video;

  return (
    <div
      {...deepDiveTarget('listing', listing.id, listing.title)}
      className="bg-white dark:bg-[#0a0a0a] rounded-xl border border-slate-200/60 dark:border-[rgba(0,255,136,0.2)] overflow-hidden hover:shadow-lg dark:hover:shadow-[0_0_20px_rgba(0,255,136,0.15)] transition-all duration-300 cursor-pointer"
      onClick={() => window.location.href = createPageUrl('ListingDetail') + '?id=' + listing.id}
    >
      <div className="relative h-36 overflow-hidden">
        <img 
          src={listing.image_url || getCategoryImage(listing.category)} 
          alt={listing.title}
          className="w-full h-full object-cover listing-image mission-image"
          style={{ filter: 'none !important', WebkitFilter: 'none !important', opacity: 1, display: 'block', visibility: 'visible', mixBlendMode: 'normal' }}
          data-no-filter="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        <Badge className={cn("absolute top-3 left-3", categoryColors[listing.category])}>
          {listing.category}
        </Badge>
        {listing.is_free && (
          <Badge className="absolute top-3 right-3 bg-emerald-500 text-white">
            Free
          </Badge>
        )}
        {listing.recurring_available && (
          <Badge className="absolute bottom-3 left-3 bg-violet-600 text-white gap-1">
            <Repeat className="w-3 h-3" />
            Recurring
          </Badge>
        )}
      </div>

      <div className="p-4">

        <div className="flex items-start justify-between gap-2">
          <h4 className="font-semibold text-slate-900 dark:text-white line-clamp-2">{listing.title}</h4>
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="shrink-0 h-8 w-8" onClick={(e) => e.stopPropagation()}>
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onAction?.('edit', listing)}>
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAction?.('toggle', listing)}>
                  {listing.status === 'active' ? (
                    <>
                      <Pause className="w-4 h-4 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Activate
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAction?.('boost', listing)}>
                  <Zap className="w-4 h-4 mr-2" />
                  Boost
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mt-2">{listing.description}</p>

        <div className="flex items-center gap-3 mt-3">
          <div 
            className="flex items-center gap-2 cursor-pointer" 
            data-user-id={listing.owner_id}
          >
            <Avatar className="w-9 h-9">
              <AvatarImage src={listing.owner_avatar} />
              <AvatarFallback className="text-sm bg-violet-100 text-violet-700">
                {listing.owner_name?.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{listing.owner_name}</span>
          </div>
        </div>
        <div className="mt-2">
          <SellerStatsBar sellerId={listing.owner_id} compact />
        </div>

        <div className="flex items-center gap-4 mt-3 text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {listing.duration_minutes}min
          </div>
          <div className="flex items-center gap-1">
            <DeliveryIcon className="w-4 h-4" />
            {listing.delivery_mode}
          </div>
        </div>

        {isOwner && (
          <div className="flex items-center gap-4 mt-3 pt-3 border-t border-slate-100 text-sm">
            <div className="flex items-center gap-1 text-slate-500">
              <Eye className="w-4 h-4" />
              {listing.views_count || 0} views
            </div>
            <div className="flex items-center gap-1 text-slate-500">
              <MessageCircle className="w-4 h-4" />
              {listing.requests_count || 0} requests
            </div>
            <div className="flex items-center gap-1 text-emerald-600 ml-auto">
              <TrendingUp className="w-4 h-4" />
              {listing.bookings_count || 0} booked
            </div>
          </div>
        )}

        {/* Skills tags */}
        {listing.skills?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {listing.skills.slice(0, 3).map(skill => (
              <span key={skill} className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                {skill}
              </span>
            ))}
            {listing.skills.length > 3 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                +{listing.skills.length - 3}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 mt-4">
          {!listing.is_free && (
            <div className="flex flex-col">
              {listing.payment_type === 'ggg_only' || listing.payment_type === 'hybrid' ? (
                <div className="flex items-center gap-1 text-lg font-bold text-amber-600 dark:text-amber-400">
                  <Coins className="w-4 h-4" />
                  {listing.price_ggg} GGG
                </div>
              ) : (
                <div className="text-lg font-bold text-slate-900 dark:text-white">
                  ${listing.price_amount}
                </div>
              )}
              {listing.payment_type === 'time_only' && (
                <div className="text-sm text-violet-600 dark:text-violet-400 font-medium">
                  {listing.time_credits}h credits
                </div>
              )}
              {listing.payment_type === 'hybrid' && listing.time_credits > 0 && (
                <div className="text-xs text-slate-500">
                  + {listing.time_credits}h credits
                </div>
              )}
            </div>
          )}
          <Button 
            className={cn(
              "flex-1 rounded-lg",
              listing.listing_type === 'request' 
                ? "bg-amber-600 hover:bg-amber-700"
                : "bg-violet-600 hover:bg-violet-700"
            )}
            onClick={(e) => { e.stopPropagation(); onAction?.('book', listing); }}
            title={listing.listing_type === 'request' ? 'Send an offer to help with this request' : 'Send a booking request to the host'}
          >
            {listing.listing_type === 'request' ? 'Offer to Help' : 'Request to Book'}
          </Button>
        </div>
        <RecordKeepActions type="listing" id={listing.id} title={listing.title} watchAndPinOnly />
      </div>
    </div>
  );
}