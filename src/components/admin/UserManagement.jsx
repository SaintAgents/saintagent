import React, { useState } from 'react';
import { systemConfirm, systemError, systemNotice, systemPrompt } from '@/components/system/systemDialogs.js';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue } from
"@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle } from
"@/components/ui/dialog";
import { Search, Shield, Ban, CheckCircle, XCircle, Edit, Calendar, RefreshCw, ArrowDownAZ, Hash, Clock, Recycle, Package, Star, Trash2, MessageSquare, UserPlus, Download, ClipboardCheck, AlertTriangle, Info, Loader2 } from "lucide-react";
import { toast } from 'sonner';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from 'date-fns';
import GGGEarningsHistory from '@/components/admin/GGGEarningsHistory';

export default function UserManagement({ viewerRole = 'admin' }) {
  const viewerIsAdmin = viewerRole === 'admin';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [sortOrder, setSortOrder] = useState('date'); // 'date', 'alpha', 'sa'
  const [testimonialsOpen, setTestimonialsOpen] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState(null);
  const queryClient = useQueryClient();

  const { data: profiles = [], isLoading, error } = useQuery({
    queryKey: ['allProfiles'],
    queryFn: () => base44.entities.UserProfile.list('-created_date', 500),
    staleTime: 0,
    refetchOnMount: true
  });
  
  console.log('UserManagement - profiles loaded:', profiles?.length, 'loading:', isLoading, 'error:', error);

  const updateProfileMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.UserProfile.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allProfiles'] });
      setSelectedUser(null);
    }
  });

  const { data: userRecords = [] } = useQuery({
    queryKey: ['userRecord', selectedUser?.user_id],
    queryFn: () => base44.entities.User.filter({ email: selectedUser.user_id }),
    enabled: !!selectedUser?.user_id
  });
  const userRecord = userRecords?.[0];

  // Wallet for selected user (authoritative balance)
  const { data: walletRes } = useQuery({
    queryKey: ['wallet', selectedUser?.user_id],
    queryFn: async () => {
      const { data } = await base44.functions.invoke('walletEngine', {
        action: 'getWallet',
        payload: { user_id: selectedUser.user_id }
      });
      return data;
    },
    enabled: !!selectedUser?.user_id,
    refetchInterval: 5000
  });
  const walletAvailable = walletRes?.wallet?.available_balance ?? selectedUser?.ggg_balance ?? 0;

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.User.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userRecord'] });
    }
  });

  // Testimonials for selected user
  const { data: userTestimonials = [] } = useQuery({
    queryKey: ['userTestimonials', selectedUser?.user_id],
    queryFn: async () => {
      const given = await base44.entities.Testimonial.filter({ from_user_id: selectedUser.user_id }, '-created_date', 50);
      const received = await base44.entities.Testimonial.filter({ to_user_id: selectedUser.user_id }, '-created_date', 50);
      return { given: given || [], received: received || [] };
    },
    enabled: !!selectedUser?.user_id && testimonialsOpen
  });

  const deleteTestimonialMutation = useMutation({
    mutationFn: (id) => base44.entities.Testimonial.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userTestimonials'] });
    }
  });

  const updateTestimonialMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Testimonial.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userTestimonials'] });
      setEditingTestimonial(null);
    }
  });

  const searchLower = searchQuery.toLowerCase().trim();
  const filteredProfiles = profiles
    .filter((p) => {
      if (!searchLower) return true;
      return (
        p.display_name?.toLowerCase().includes(searchLower) ||
        p.handle?.toLowerCase().includes(searchLower) ||
        p.user_id?.toLowerCase().includes(searchLower) ||
        p.sa_number?.toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => {
      if (sortOrder === 'alpha') {
        return (a.display_name || '').localeCompare(b.display_name || '');
      } else if (sortOrder === 'sa') {
        const saA = a.sa_number || 'zzzzzz';
        const saB = b.sa_number || 'zzzzzz';
        return saA.localeCompare(saB);
      }
      // Default: date (newest first)
      return new Date(b.created_date) - new Date(a.created_date);
    });

  const handleChangeRole = async (profile, newRole) => {
    if (await systemConfirm(`Change ${profile.display_name}'s role to ${newRole}?`)) {
      updateProfileMutation.mutate({
        id: profile.id,
        data: { leader_tier: newRole }
      });
    }
  };

  const handleAdjustGGG = async (profile, amount) => {
    const direction = amount >= 0 ? 'CREDIT' : 'DEBIT';
    const absAmount = Math.abs(amount);
    const reason = (await systemPrompt('Reason for this GGG adjustment (required):'))?.trim();
    if (!reason) return;
    try {
      const { data } = await base44.functions.invoke('walletEngine', {
        action: 'adjustment',
        payload: { user_id: profile.user_id, amount: absAmount, direction, memo: reason }
      });
      await queryClient.invalidateQueries({ queryKey: ['allProfiles'] });
      await queryClient.invalidateQueries({ queryKey: ['wallet', profile.user_id] });
      // Update selectedUser state to reflect change immediately
      setSelectedUser(prev => prev ? { ...prev, ggg_balance: data?.wallet?.available_balance ?? prev.ggg_balance } : null);
      systemNotice(`✓ GGG ${direction === 'CREDIT' ? 'added' : 'removed'}: ${absAmount.toFixed(6)}\nNew balance: ${data?.wallet?.available_balance?.toFixed(6) || 'updated'}`);
    } catch (err) {
      systemError('Error adjusting GGG: ' + (err.message || 'Unknown error'));
    }
  };

  const handleProfileSave = () => {
    if (!selectedUser) return;
    updateProfileMutation.mutate({
      id: selectedUser.id,
      data: {
        display_name: selectedUser.display_name,
        handle: selectedUser.handle,
        status: selectedUser.status,
        dm_policy: selectedUser.dm_policy
      }
    });
  };

  const handleChangeUserRole = async (newRole) => {
    if (!userRecord) return;
    if (await systemConfirm(`Change user role to ${newRole}?`)) {
      updateUserMutation.mutate({ id: userRecord.id, data: { role: newRole } });
    }
  };

  const handleDeleteProfile = async () => {
    if (!selectedUser) return;
    const freedSA = selectedUser.sa_number;
    if (await systemConfirm('Delete this UserProfile? This cannot be undone.' + (freedSA ? ` SA#${freedSA} will be returned to the unassigned pool.` : ''))) {
      // Clear SA number before delete to track it as unassigned
      if (freedSA && !freedSA.startsWith('Demo')) {
        await base44.entities.UserProfile.update(selectedUser.id, { sa_number: null });
      }
      await base44.entities.UserProfile.delete(selectedUser.id);
      await queryClient.invalidateQueries({ queryKey: ['allProfiles'] });
      await queryClient.invalidateQueries({ queryKey: ['unassignedSAPool'] });
      await queryClient.refetchQueries({ queryKey: ['allProfiles'] });
      setSelectedUser(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!userRecord) return;
    const freedSA = selectedUser?.sa_number;
    if (await systemConfirm('Delete this user account? This will remove login access and their directory profile.' + (freedSA ? ` SA#${freedSA} will be returned to the unassigned pool.` : ''))) {
      await base44.entities.User.delete(userRecord.id);
      // Also remove from the directory by deleting their UserProfile if present
      if (selectedUser?.id) {
        try {await base44.entities.UserProfile.delete(selectedUser.id);} catch {}
      }
      await queryClient.invalidateQueries({ queryKey: ['allProfiles'] });
      await queryClient.invalidateQueries({ queryKey: ['unassignedSAPool'] });
      await queryClient.refetchQueries({ queryKey: ['allProfiles'] });
      setSelectedUser(null);
    }
  };

  const handlePurgeData = async () => {
    const email = selectedUser?.user_id;
    if (!email) return;
    if (!await systemConfirm("Permanently delete this user's messages and notifications?")) return;
    const [msgsOut, msgsIn, notifs] = await Promise.all([
    base44.entities.Message.filter({ from_user_id: email }, '-created_date', 1000),
    base44.entities.Message.filter({ to_user_id: email }, '-created_date', 1000),
    base44.entities.Notification.filter({ user_id: email }, '-created_date', 1000)]
    );
    await Promise.all([...(msgsOut || []), ...(msgsIn || [])].map((m) => base44.entities.Message.delete(m.id)));
    await Promise.all((notifs || []).map((n) => base44.entities.Notification.delete(n.id)));
  };

  const [customGGGAmount, setCustomGGGAmount] = useState('');
  const [auditResult, setAuditResult] = useState(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('user');
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [isInviting, setIsInviting] = useState(false);

  const handleInviteUser = async () => {
    if (!inviteEmail.trim()) return;
    setIsInviting(true);
    try {
      // Map custom roles to API-compatible roles (API only supports 'user' or 'admin')
      const apiRole = inviteRole === 'admin' || inviteRole === 'administrator' ? 'admin' : 'user';
      await base44.users.inviteUser(inviteEmail.trim(), apiRole);
      
      // Send role-specific welcome email with responsibilities
      try {
        await base44.functions.invoke('sendInviteEmail', {
          emails: [inviteEmail.trim()],
          role: inviteRole,
          senderName: 'SaintAgent Admin'
        });
      } catch (emailErr) {
        console.warn('Role email send failed:', emailErr);
      }

      toast.success(`Invitation sent to ${inviteEmail} as ${inviteRole}`);
      setInviteEmail('');
      setInviteDialogOpen(false);
    } catch (err) {
      toast.error('Failed to invite: ' + (err.message || 'Unknown error'));
    } finally {
      setIsInviting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="col-span-2">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by name, handle, or email..."
                className="pl-10" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 p-6 text-center">
            <Button 
              onClick={() => setInviteDialogOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Invite User
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 p-6 text-center">
            <p className="text-emerald-600 text-3xl font-bold">
              {isLoading ? '...' : profiles.length}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {isLoading ? 'Loading...' : 'Total Users'}
            </p>
            {error && <p className="text-red-500 text-xs mt-1">Error loading</p>}
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader className="p-6 flex flex-row items-center justify-between gap-3">
          <CardTitle>User Directory</CardTitle>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs h-8"
              onClick={() => {
                const isDemoProfile = (p) => {
                  const uid = (p.user_id || '').toLowerCase();
                  const handle = (p.handle || '').toLowerCase();
                  return uid.includes('demo') || uid.endsWith('@demo.sa') || handle.startsWith('demouser');
                };
                const realUsers = profiles.filter(p => !isDemoProfile(p));
                const escape = (v) => { const s = String(v || ''); return s.includes(',') || s.includes('"') || s.includes('\n') ? '"' + s.replace(/"/g, '""') + '"' : s; };
                const header = 'Name,SA Number,Email';
                const rows = realUsers.map(p => [escape(p.display_name), escape(p.sa_number), escape(p.user_id)].join(','));
                const csv = [header, ...rows].join('\n');
                const blob = new Blob([csv], { type: 'text/csv' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `users_export_${new Date().toISOString().slice(0,10)}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success(`Exported ${realUsers.length} users (demo excluded)`);
              }}
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </Button>
          <Tabs value={sortOrder} onValueChange={setSortOrder} className="w-auto">
            <TabsList className="h-8">
              <TabsTrigger value="date" className="text-xs px-3 gap-1">
                <Clock className="w-3 h-3" /> Date
              </TabsTrigger>
              <TabsTrigger value="alpha" className="text-xs px-3 gap-1">
                <ArrowDownAZ className="w-3 h-3" /> A-Z
              </TabsTrigger>
              <TabsTrigger value="sa" className="text-xs px-3 gap-1">
                <Hash className="w-3 h-3" /> SA#
              </TabsTrigger>
            </TabsList>
          </Tabs>
          </div>
        </CardHeader>
        <CardContent className="pt-0 p-6">
          <ScrollArea className="h-[600px]">
            <div className="space-y-2">
              {isLoading && (
                <div className="text-center py-8 text-muted-foreground">Loading users...</div>
              )}
              {!isLoading && filteredProfiles.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">No users found</div>
              )}
              {filteredProfiles.map((profile) =>
              <div
                key={profile.id}
                className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors flex-wrap sm:flex-nowrap cursor-pointer"
                onClick={() => {
                  setInviteEmail(profile.user_id || '');
                  setInviteDialogOpen(true);
                }}>

                  <div 
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      document.dispatchEvent(new CustomEvent('openProfile', { detail: { userId: profile.user_id } }));
                    }}
                  >
                    <Avatar className="w-12 h-12 hover:ring-2 hover:ring-emerald-400 transition-all">
                      <AvatarImage src={profile.avatar_url} />
                      <AvatarFallback>{profile.display_name?.charAt(0)}</AvatarFallback>
                    </Avatar>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">
                        {profile.display_name}
                        {profile.sa_number ? (
                          <span className="text-muted-foreground font-normal ml-1.5">SA#{profile.sa_number}</span>
                        ) : (
                          <span className="text-slate-400 text-xs ml-1.5">(No SA#)</span>
                        )}
                      </p>
                      {profile.leader_tier === 'verified144k' &&
                    <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">144K Leader</Badge>
                    }
                      {profile.leader_tier === 'candidate' &&
                    <Badge variant="outline" className="bg-purple-500/20 text-purple-400 border-purple-500/30">Candidate</Badge>
                    }
                    </div>
                    <p className="text-sm text-muted-foreground">@{profile.handle} • {profile.user_id}</p>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-4 text-sm flex-shrink-0">
                    <div className="text-center min-w-[60px] sm:min-w-[80px] hidden sm:block">
                      <p className="font-semibold flex items-center justify-center gap-1">
                        <Calendar className="w-3 h-3 text-muted-foreground" />
                        {profile.created_date ? new Date(profile.created_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }) : '-'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {profile.created_date ? (() => {
                          const date = new Date(profile.created_date);
                          const now = new Date();
                          // If date is in the future, just show "Just now"
                          if (date > now) return 'Just now';
                          return formatDistanceToNow(date, { addSuffix: true });
                        })() : 'Joined'}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="font-semibold">{profile.ggg_balance?.toFixed(2) || 0}</p>
                      <p className="text-xs text-muted-foreground">GGG</p>
                    </div>
                    <div className="text-center">
                      <p className="font-semibold capitalize">{profile.rank_code || 'seeker'}</p>
                      <p className="text-xs text-muted-foreground">Rank</p>
                    </div>
                    <div className={cn(
                    "w-2 h-2 rounded-full",
                    profile.status === 'online' ? "bg-emerald-500" : "bg-slate-500"
                  )} />
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInviteEmail(profile.user_id || '');
                        setInviteDialogOpen(true);
                      }}
                      className="text-violet-600 hover:bg-violet-50 px-1.5 text-xs font-medium h-7 sm:h-8"
                      title="Invite / re-invite this user"
                    >
                      <UserPlus className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setSelectedUser(profile);
                      }} 
                      className="bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500 px-2 sm:px-3 text-xs font-medium h-7 sm:h-8"
                    >
                      <Edit className="w-3 h-3 sm:mr-1" />
                      <span className="hidden sm:inline">Manage</span>
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Invite User Modal */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="max-w-md bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <UserPlus className="w-5 h-5 text-emerald-500" />
              Invite New User
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <label className="text-sm font-medium text-slate-300 mb-2 block">Email Address</label>
              <Input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="user@example.com"
                className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-300 mb-2 block">Role</label>
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600">
                  <SelectItem value="user" className="text-white">User</SelectItem>
                  <SelectItem value="member" className="text-white">Member</SelectItem>
                  <SelectItem value="contributor" className="text-white">Contributor</SelectItem>
                  <SelectItem value="reviewer" className="text-white">Reviewer</SelectItem>
                  <SelectItem value="moderator" className="text-white">Moderator</SelectItem>
                  <SelectItem value="coordinator" className="text-white">Coordinator</SelectItem>
                  <SelectItem value="guardian_role" className="text-white">Guardian</SelectItem>
                  <SelectItem value="council_member" className="text-white">Council Member</SelectItem>
                  {viewerIsAdmin && <SelectItem value="admin" className="text-white">Admin</SelectItem>}
                  {viewerIsAdmin && <SelectItem value="administrator" className="text-white">Administrator</SelectItem>}
                  {viewerIsAdmin && <SelectItem value="architect" className="text-white">Architect</SelectItem>}
                  {viewerIsAdmin && <SelectItem value="founder_custodian" className="text-white">Founder / Custodian</SelectItem>}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setInviteDialogOpen(false)} className="border-slate-600 text-slate-300 hover:bg-slate-800">
                Cancel
              </Button>
              <Button 
                onClick={handleInviteUser}
                disabled={!inviteEmail.trim() || isInviting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isInviting ? 'Sending...' : 'Send Invitation'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* User Management Modal */}
      <Dialog open={!!selectedUser} onOpenChange={() => { setSelectedUser(null); setAuditResult(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" style={{ WebkitOverflowScrolling: 'touch' }}>
          <DialogHeader className="sticky top-0 z-10 bg-white dark:bg-slate-900 pb-2">
            <DialogTitle>Manage User: {selectedUser?.display_name}</DialogTitle>
          </DialogHeader>

          {selectedUser &&
          <div className="space-y-6 pb-4">
              {/* User Info */}
              <div className="flex items-center gap-4 p-4 rounded-lg bg-slate-50">
                <Avatar className="w-16 h-16">
                  <AvatarImage src={selectedUser.avatar_url} />
                  <AvatarFallback>{selectedUser.display_name?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-slate-900">{selectedUser.display_name}</p>
                  <p className="text-sm text-slate-500">@{selectedUser.handle}</p>
                  <p className="text-xs text-slate-400">{selectedUser.user_id}</p>
                </div>
              </div>

              {/* User Role - admin only */}
              {viewerIsAdmin && (
                <div className="p-4 rounded-lg border-2 border-violet-300 bg-violet-50">
                  <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-violet-600" />
                    User Role (System)
                  </h3>
                  <Select
                    value={userRecord?.role || 'user'}
                    onValueChange={(v) => handleChangeUserRole(v)}>
                    <SelectTrigger><SelectValue placeholder="Role" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="coordinator">Coordinator</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-slate-500 mt-2">Admin = full access. Coordinator = admin dashboard without financial controls. User = standard access.</p>
                </div>
              )}

              {/* GGG Balance Controls - admin only */}
              {viewerIsAdmin && <div>
                <h3 className="font-semibold text-slate-900 mb-3">GGG Balance</h3>
                <div className="flex items-center gap-3 flex-wrap">
                  <p className="text-2xl font-bold text-slate-900">
                    {walletAvailable?.toFixed?.(6) || 0}
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant="outline" onClick={() => handleAdjustGGG(selectedUser, -1)}>
                      -1
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleAdjustGGG(selectedUser, -0.5)}>
                      -0.5
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleAdjustGGG(selectedUser, -0.1)}>
                      -0.1
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleAdjustGGG(selectedUser, 0.1)}>
                      +0.1
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleAdjustGGG(selectedUser, 0.5)}>
                      +0.5
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleAdjustGGG(selectedUser, 1)}>
                      +1
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <Input
                    type="number"
                    step="0.000001"
                    placeholder="Custom amount (e.g. 0.1)"
                    value={customGGGAmount}
                    onChange={(e) => setCustomGGGAmount(e.target.value)}
                    className="w-48"
                  />
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => {
                      const amt = parseFloat(customGGGAmount);
                      if (!isNaN(amt) && amt !== 0) {
                        handleAdjustGGG(selectedUser, amt);
                        setCustomGGGAmount('');
                      }
                    }}
                    disabled={!customGGGAmount || isNaN(parseFloat(customGGGAmount))}
                  >
                    Apply
                  </Button>
                </div>
                {/* Audit GGG Button */}
                <div className="mt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2 border-amber-300 text-amber-700 hover:bg-amber-50"
                    disabled={auditLoading}
                    onClick={async () => {
                      setAuditLoading(true);
                      setAuditResult(null);
                      try {
                        const { data } = await base44.functions.invoke('auditGGGBalance', { user_id: selectedUser.user_id });
                        setAuditResult(data);
                      } catch (err) {
                        toast.error('Audit failed: ' + (err.message || 'Unknown error'));
                      } finally {
                        setAuditLoading(false);
                      }
                    }}
                  >
                    {auditLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
                    Audit GGG Balance
                  </Button>
                </div>

                {/* Audit Results */}
                {auditResult && (
                  <div className={cn(
                    "mt-4 p-4 rounded-lg border-2",
                    auditResult.is_healthy 
                      ? "border-emerald-300 bg-emerald-50" 
                      : "border-amber-300 bg-amber-50"
                  )}>
                    <div className="flex items-center gap-2 mb-3">
                      {auditResult.is_healthy 
                        ? <CheckCircle className="w-5 h-5 text-emerald-600" />
                        : <AlertTriangle className="w-5 h-5 text-amber-600" />
                      }
                      <h4 className="font-semibold text-slate-900">
                        {auditResult.is_healthy ? 'Balance Verified ✓' : 'Discrepancies Found'}
                      </h4>
                      <span className="text-xs text-slate-500 ml-auto">
                        {new Date(auditResult.audit_timestamp).toLocaleString()}
                      </span>
                    </div>

                    {/* Balance Comparison */}
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="p-2 rounded bg-white border">
                        <p className="text-xs text-slate-500">Profile Balance</p>
                        <p className="font-bold text-lg">{auditResult.balances.profile_ggg_balance}</p>
                      </div>
                      <div className="p-2 rounded bg-white border">
                        <p className="text-xs text-slate-500">Wallet Balance</p>
                        <p className="font-bold text-lg">{auditResult.balances.wallet_available}</p>
                        {auditResult.balances.wallet_locked > 0 && (
                          <p className="text-xs text-amber-600">+ {auditResult.balances.wallet_locked} locked</p>
                        )}
                      </div>
                      <div className="p-2 rounded bg-white border">
                        <p className="text-xs text-slate-500">Ledger Sum ({auditResult.ledger.wallet_tx_count} txs)</p>
                        <p className="font-bold text-lg">{auditResult.ledger.wallet_tx_computed_balance}</p>
                      </div>
                      <div className="p-2 rounded bg-white border">
                        <p className="text-xs text-slate-500">Credits / Debits</p>
                        <p className="text-sm font-medium text-emerald-600">+{auditResult.ledger.total_credits}</p>
                        <p className="text-sm font-medium text-rose-600">-{auditResult.ledger.total_debits}</p>
                      </div>
                    </div>

                    {/* Transaction Breakdown */}
                    {Object.keys(auditResult.ledger.tx_breakdown).length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs font-semibold text-slate-600 mb-1">Transaction Breakdown</p>
                        <div className="space-y-1">
                          {Object.entries(auditResult.ledger.tx_breakdown).map(([type, data]) => (
                            <div key={type} className="flex items-center justify-between text-xs bg-white rounded px-2 py-1 border">
                              <span className="font-mono text-slate-700">{type}</span>
                              <span className="text-slate-500">
                                {data.count}x · 
                                <span className="text-emerald-600 ml-1">+{data.credits}</span>
                                <span className="text-rose-600 ml-1">-{data.debits}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Legacy Transactions */}
                    {auditResult.legacy.legacy_tx_count > 0 && (
                      <div className="mb-3 p-2 rounded bg-white border">
                        <p className="text-xs text-slate-500">Legacy GGGTransactions: {auditResult.legacy.legacy_tx_count}</p>
                        <p className="text-sm font-medium">Sum: {auditResult.legacy.legacy_sum}</p>
                      </div>
                    )}

                    {/* Discrepancies */}
                    {auditResult.discrepancies.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-slate-600">Issues</p>
                        {auditResult.discrepancies.map((d, i) => (
                          <div key={i} className={cn(
                            "flex items-start gap-2 text-xs p-2 rounded",
                            d.severity === 'critical' && "bg-rose-100 text-rose-800",
                            d.severity === 'warning' && "bg-amber-100 text-amber-800",
                            d.severity === 'info' && "bg-blue-100 text-blue-800"
                          )}>
                            {d.severity === 'critical' ? <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                            <span>{d.message}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Fix sync button when profile != wallet */}
                    {auditResult.fix_available && (
                      <div className="mt-3">
                        <Button
                          size="sm"
                          className="bg-amber-600 hover:bg-amber-700 text-white gap-2"
                          onClick={async () => {
                            try {
                              await base44.entities.UserProfile.update(selectedUser.id, {
                                ggg_balance: auditResult.balances.wallet_available
                              });
                              toast.success('Profile balance synced to wallet balance');
                              setAuditResult(null);
                              queryClient.invalidateQueries({ queryKey: ['allProfiles'] });
                              queryClient.invalidateQueries({ queryKey: ['wallet', selectedUser.user_id] });
                            } catch (err) {
                              toast.error('Fix failed: ' + err.message);
                            }
                          }}
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Sync Profile to Wallet Balance
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>}

              {/* GGG Earnings History */}
              {viewerIsAdmin && selectedUser?.user_id && (
                <GGGEarningsHistory userId={selectedUser.user_id} />
              )}

              {/* Leader Status */}
              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Leader Status</h3>
                <Select
                value={selectedUser.leader_tier || 'none'}
                onValueChange={(value) => handleChangeRole(selectedUser, value)}>

                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Regular User</SelectItem>
                    <SelectItem value="candidate">Leader Candidate</SelectItem>
                    <SelectItem value="verified144k">144K Verified Leader</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Profile Basics */}
              <div>
                <h3 className="font-semibold text-slate-900 mb-3">Profile Basics</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Input
                  placeholder="Display Name"
                  value={selectedUser.display_name || ''}
                  onChange={(e) => setSelectedUser({ ...selectedUser, display_name: e.target.value })} />

                  <Input
                  placeholder="@handle"
                  value={selectedUser.handle || ''}
                  onChange={(e) => setSelectedUser({ ...selectedUser, handle: e.target.value })} />

                  <Select
                  value={selectedUser.status || 'online'}
                  onValueChange={(v) => setSelectedUser({ ...selectedUser, status: v })}>

                    <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="online">Online</SelectItem>
                      <SelectItem value="focus">Focus</SelectItem>
                      <SelectItem value="dnd">Do Not Disturb</SelectItem>
                      <SelectItem value="offline">Offline</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select
                  value={selectedUser.dm_policy || 'everyone'}
                  onValueChange={(v) => setSelectedUser({ ...selectedUser, dm_policy: v })}>

                    <SelectTrigger><SelectValue placeholder="DM Policy" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="everyone">Everyone</SelectItem>
                      <SelectItem value="followers">Followers</SelectItem>
                      <SelectItem value="mutual">Mutuals</SelectItem>
                      <SelectItem value="none">No one</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="text-right mt-3">
                  <Button size="sm" className="rounded-lg" onClick={handleProfileSave}>Save Profile</Button>
                </div>
              </div>

              {/* Danger Zone - admin only */}
              {viewerIsAdmin && (
                <div className="border border-rose-200 bg-rose-50 rounded-lg p-4">
                  <h3 className="font-semibold text-rose-700 mb-2">Danger Zone</h3>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" className="border-rose-300 text-rose-700 hover:bg-rose-100" onClick={handlePurgeData}>
                      Purge Messages & Notifications
                    </Button>
                    <Button variant="outline" className="border-rose-300 text-rose-700 hover:bg-rose-100" onClick={handleDeleteProfile}>
                      Delete Profile
                    </Button>
                    <Button variant="outline" className="border-rose-300 text-rose-700 hover:bg-rose-100" onClick={handleDeleteUser} disabled={!userRecord}>
                      Delete User Account
                    </Button>
                  </div>
                </div>
              )}

              {/* Stats */}
              <div>
                <h3 className="font-semibold text-slate-900 mb-3">User Stats</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-3 rounded-lg bg-slate-50">
                    <p className="text-2xl font-bold text-slate-900">{selectedUser.follower_count || 0}</p>
                    <p className="text-xs text-slate-500">Followers</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50">
                    <p className="text-2xl font-bold text-slate-900">{selectedUser.reach_score || 0}</p>
                    <p className="text-xs text-slate-500">Reach</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50">
                    <p className="text-2xl font-bold text-slate-900">{selectedUser.meetings_completed || 0}</p>
                    <p className="text-xs text-slate-500">Meetings</p>
                  </div>
                </div>
              </div>

              {/* Testimonials Management */}
              <div>
                <button 
                  onClick={() => setTestimonialsOpen(!testimonialsOpen)}
                  className="flex items-center gap-2 font-semibold text-slate-900 mb-3 hover:text-violet-600 transition-colors"
                >
                  <Star className="w-4 h-4 text-amber-500" />
                  Testimonials
                  <Badge variant="outline" className="ml-2">
                    {testimonialsOpen ? 'Hide' : 'Show'}
                  </Badge>
                </button>
                
                {testimonialsOpen && (
                  <div className="space-y-4">
                    {/* Received Testimonials */}
                    <div>
                      <p className="text-sm font-medium text-slate-600 mb-2">Received ({userTestimonials.received?.length || 0})</p>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {userTestimonials.received?.length === 0 && (
                          <p className="text-xs text-slate-400">No testimonials received</p>
                        )}
                        {userTestimonials.received?.map((t) => (
                          <div key={t.id} className="p-2 rounded-lg bg-amber-50 border border-amber-100">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-slate-700">From: {t.from_name}</p>
                                <div className="flex items-center gap-1 my-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star key={i} className={cn("w-3 h-3", i < t.rating ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
                                  ))}
                                </div>
                                {editingTestimonial?.id === t.id ? (
                                  <textarea
                                    value={editingTestimonial.text}
                                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, text: e.target.value })}
                                    className="w-full text-xs p-1 border rounded"
                                    rows={2}
                                  />
                                ) : (
                                  <p className="text-xs text-slate-600 line-clamp-2">{t.text}</p>
                                )}
                              </div>
                              <div className="flex gap-1 shrink-0">
                                {editingTestimonial?.id === t.id ? (
                                  <>
                                    <Button 
                                      size="icon" 
                                      variant="ghost" 
                                      className="h-6 w-6"
                                      onClick={() => updateTestimonialMutation.mutate({ id: t.id, data: { text: editingTestimonial.text } })}
                                    >
                                      <CheckCircle className="w-3 h-3 text-green-600" />
                                    </Button>
                                    <Button 
                                      size="icon" 
                                      variant="ghost" 
                                      className="h-6 w-6"
                                      onClick={() => setEditingTestimonial(null)}
                                    >
                                      <XCircle className="w-3 h-3 text-slate-400" />
                                    </Button>
                                  </>
                                ) : (
                                  <>
                                    <Button 
                                      size="icon" 
                                      variant="ghost" 
                                      className="h-6 w-6"
                                      onClick={() => setEditingTestimonial({ id: t.id, text: t.text })}
                                    >
                                      <Edit className="w-3 h-3 text-slate-400" />
                                    </Button>
                                    <Button 
                                      size="icon" 
                                      variant="ghost" 
                                      className="h-6 w-6"
                                      onClick={async () => {
                                        if (await systemConfirm('Delete this testimonial?')) {
                                          deleteTestimonialMutation.mutate(t.id);
                                        }
                                      }}
                                    >
                                      <Trash2 className="w-3 h-3 text-rose-400" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Given Testimonials */}
                    <div>
                      <p className="text-sm font-medium text-slate-600 mb-2">Given ({userTestimonials.given?.length || 0})</p>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {userTestimonials.given?.length === 0 && (
                          <p className="text-xs text-slate-400">No testimonials given</p>
                        )}
                        {userTestimonials.given?.map((t) => (
                          <div key={t.id} className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium text-slate-700">To: {t.to_user_id}</p>
                                <div className="flex items-center gap-1 my-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star key={i} className={cn("w-3 h-3", i < t.rating ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
                                  ))}
                                </div>
                                {editingTestimonial?.id === t.id ? (
                                  <textarea
                                    value={editingTestimonial.text}
                                    onChange={(e) => setEditingTestimonial({ ...editingTestimonial, text: e.target.value })}
                                    className="w-full text-xs p-1 border rounded"
                                    rows={2}
                                  />
                                ) : (
                                  <p className="text-xs text-slate-600 line-clamp-2">{t.text}</p>
                                )}
                              </div>
                              <div className="flex gap-1 shrink-0">
                                {editingTestimonial?.id === t.id ? (
                                  <>
                                    <Button 
                                      size="icon" 
                                      variant="ghost" 
                                      className="h-6 w-6"
                                      onClick={() => updateTestimonialMutation.mutate({ id: t.id, data: { text: editingTestimonial.text } })}
                                    >
                                      <CheckCircle className="w-3 h-3 text-green-600" />
                                    </Button>
                                    <Button 
                                      size="icon" 
                                      variant="ghost" 
                                      className="h-6 w-6"
                                      onClick={() => setEditingTestimonial(null)}
                                    >
                                      <XCircle className="w-3 h-3 text-slate-400" />
                                    </Button>
                                  </>
                                ) : (
                                  <>
                                    <Button 
                                      size="icon" 
                                      variant="ghost" 
                                      className="h-6 w-6"
                                      onClick={() => setEditingTestimonial({ id: t.id, text: t.text })}
                                    >
                                      <Edit className="w-3 h-3 text-slate-400" />
                                    </Button>
                                    <Button 
                                      size="icon" 
                                      variant="ghost" 
                                      className="h-6 w-6"
                                      onClick={async () => {
                                        if (await systemConfirm('Delete this testimonial?')) {
                                          deleteTestimonialMutation.mutate(t.id);
                                        }
                                      }}
                                    >
                                      <Trash2 className="w-3 h-3 text-rose-400" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          }
        </DialogContent>
      </Dialog>
    </div>);

}