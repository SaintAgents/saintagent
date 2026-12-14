import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  Users, Plus, Globe, Lock, Share2, 
  TrendingUp, LayoutGrid, List, Upload, HelpCircle, Sparkles,
  BarChart3, Brain, Bot, Zap, Eye, EyeOff, Columns3, Mail, Calendar,
  ExternalLink, Send, FileBarChart
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import ContactCard from '@/components/crm/ContactCard';
import ContactFormModal from '@/components/crm/ContactFormModal';
import FederatedGraphView from '@/components/crm/FederatedGraphView';
import AccessRequestsPanel from '@/components/crm/AccessRequestsPanel';
import CRMStatsBar from '@/components/crm/CRMStatsBar';
import ContactImportModal from '@/components/crm/ContactImportModal';
import NetworkHelpModal from '@/components/crm/NetworkHelpModal';
import ContactDetailModal from '@/components/crm/ContactDetailModal';
import ContactSummaryHeader from '@/components/crm/ContactSummaryHeader';
import ContactCleanupModal from '@/components/crm/ContactCleanupModal';
import ContactEnrichModal from '@/components/crm/ContactEnrichModal';
import CRMAnalyticsDashboard from '@/components/crm/CRMAnalyticsDashboard';
import BatchFederationPanel from '@/components/crm/BatchFederationPanel';
import ContactScoringEngine from '@/components/crm/ContactScoringEngine';
import FollowUpReminderPanel from '@/components/crm/FollowUpReminderPanel';
import AutomatedFollowUpSettings from '@/components/crm/AutomatedFollowUpSettings';
import CRMAIAssistant from '@/components/crm/CRMAIAssistant';
import SynchronicityEngine from '@/components/crm/SynchronicityEngine';
import CRMResponseAgentChat from '@/components/crm/CRMResponseAgentChat';
import CRMFilterPanel from '@/components/crm/CRMFilterPanel';
import PipelineKanban from '@/components/crm/PipelineKanban';
import CRMAnalyticsPage from '@/components/crm/CRMAnalyticsPage';
import GoogleSyncPanel from '@/components/crm/GoogleSyncPanel';
import PitchCampaignDesigner from '@/components/crm/PitchCampaignDesigner';
import CRMExportCSV from '@/components/crm/CRMExportCSV';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';

const CRM_HERO_IMAGE = "https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/694f3e0401b05e6e8a042002/39cbe3778_universal_upscale_0_670aa858-8e9d-4a5c-b555-2af097ec5967_0.jpg";

export default function CRM() {
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') === 'network' ? 'network' : 'my-contacts');
  const [filters, setFilters] = useState({
    search: '', domain: 'all', leadStatus: 'all', leadSource: 'all',
    priority: 'all', strengthMin: 0, federated: 'all', tag: '', sortBy: 'newest',
  });
  const [viewMode, setViewMode] = useState('grid');
  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [importOpen, setImportOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [cleanupOpen, setCleanupOpen] = useState(false);
  const [enrichOpen, setEnrichOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState(null);
  const [batchFederateOpen, setBatchFederateOpen] = useState(false);
  const [scoringOpen, setScoringOpen] = useState(false);
  const [compactCards, setCompactCards] = useState(false);
  const [visibleCount, setVisibleCount] = useState(50);
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const contactId = params.get('contact');

  // Check for ?help in URL
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('help')) {
      setHelpOpen(true);
    }
  }, []);

  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me()
  });

  const { data: myContacts = [], isLoading: loadingContacts } = useQuery({
    queryKey: ['myContacts', currentUser?.email],
    queryFn: () => base44.entities.Contact.filter({ owner_id: currentUser.email }, '-created_date', 5000),
    enabled: !!currentUser?.email
  });

  const linkedContact = useQuery({
    queryKey: ['myContacts', currentUser?.email, 'detail', contactId],
    queryFn: async () => (await base44.entities.Contact.filter({ id:contactId, owner_id:currentUser.email }, '-created_date', 1))[0] ?? null,
    enabled: !!contactId && !!currentUser?.email,
  });
  const closeContact = () => {
    setSelectedContact(null);
    if (contactId) setParams(old => { const next = new URLSearchParams(old); next.delete('contact'); return next; }, { replace:true });
  };
  const { data: federatedContacts = [] } = useQuery({
    queryKey: ['federatedContacts'],
    queryFn: () => base44.entities.Contact.filter({ is_federated: true, permission_level: { $ne: 'private' } }, '-quality_score', 500),
    enabled: !!currentUser?.email
  });

  const { data: accessRequests = [] } = useQuery({
    queryKey: ['accessRequests', currentUser?.email],
    queryFn: () => base44.entities.ContactAccessRequest.filter({ owner_id: currentUser.email, status: 'pending' }),
    enabled: !!currentUser?.email
  });

  const { data: myContribution } = useQuery({
    queryKey: ['myContribution', currentUser?.email],
    queryFn: async () => {
      const records = await base44.entities.CRMContribution.filter({ user_id: currentUser.email });
      return records[0];
    },
    enabled: !!currentUser?.email
  });

  // Reset pagination when tab or filters change
  React.useEffect(() => { setVisibleCount(50); }, [tab, filters]);

  const sourceContacts = tab === 'my-contacts' ? myContacts : federatedContacts;

  const filteredContacts = sourceContacts.filter(c => {
    const q = filters.search.toLowerCase().trim();
    let matchesSearch = true;
    if (q) {
      // Split by spaces to allow multi-word search (all words must match somewhere)
      const words = q.split(/\s+/).filter(Boolean);
      const searchable = [
        c.name, c.company, c.email, c.domain, c.role, c.location,
        c.phone, c.notes, c.lead_status, c.lead_source, c.priority_tier,
        c.sentiment_label, c.followup_note,
        ...(c.tags || []),
        ...(c.intent_signals || []),
        c.ai_dossier?.pain_point, c.ai_dossier?.value_prop,
        c.ai_dossier?.recommended_approach, c.ai_dossier?.company_intel,
      ].filter(Boolean).join(' ').toLowerCase();
      matchesSearch = words.every(w => searchable.indexOf(w) !== -1);
    }
    const matchesDomain = filters.domain === 'all' || c.domain === filters.domain;
    const matchesStatus = filters.leadStatus === 'all' || c.lead_status === filters.leadStatus;
    const matchesSource = filters.leadSource === 'all' || c.lead_source === filters.leadSource;
    const matchesPriority = filters.priority === 'all' || c.priority_tier === filters.priority;
    const matchesStrength = (c.relationship_strength || 0) >= filters.strengthMin;
    const matchesFederated = filters.federated === 'all' ||
      (filters.federated === 'yes' && c.is_federated) ||
      (filters.federated === 'no' && !c.is_federated);
    const matchesTag = !filters.tag || (c.tags || []).some(t => t.toLowerCase().includes(filters.tag.toLowerCase()));
    return matchesSearch && matchesDomain && matchesStatus && matchesSource && matchesPriority && matchesStrength && matchesFederated && matchesTag;
  }).sort((a, b) => {
    switch (filters.sortBy) {
      case 'oldest': return new Date(a.created_date) - new Date(b.created_date);
      case 'name_asc': return (a.name || '').localeCompare(b.name || '');
      case 'name_desc': return (b.name || '').localeCompare(a.name || '');
      case 'quality_desc': return (b.quality_score || 0) - (a.quality_score || 0);
      case 'strength_desc': return (b.relationship_strength || 0) - (a.relationship_strength || 0);
      case 'last_contact': return new Date(b.last_contact_date || 0) - new Date(a.last_contact_date || 0);
      case 'stale': return (b.stale_days || 0) - (a.stale_days || 0);
      default: return new Date(b.created_date) - new Date(a.created_date);
    }
  });

  const handleEdit = (contact) => {
    setEditingContact(contact);
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingContact(null);
  };



  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-violet-50/30 dark:bg-transparent dark:bg-none relative">
      <style>{`
        [data-theme='dark'] .crm-import-btn {
          background-color: #1e293b !important;
          border-color: #475569 !important;
          color: #e5e7eb !important;
        }
        [data-theme='dark'] .crm-import-btn:hover {
          background-color: #334155 !important;
        }
        [data-theme='dark'] .crm-stats-bar {
          background-color: #1e293b !important;
          border-color: #334155 !important;
        }
      `}</style>

      {/* Hero Section */}
      <div className="page-hero relative h-48 md:h-56 overflow-hidden">
        <img
          src={CRM_HERO_IMAGE}
          alt="Contact Network"
          className="hero-image w-full h-full object-cover"
          style={{ filter: 'none', WebkitFilter: 'none', opacity: 1, display: 'block', visibility: 'visible' }}
          data-no-filter="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 hero-content">
          <div className="flex items-center gap-3 mb-2">
            <Users className="w-7 h-7 text-violet-400" />
            <h1 className="text-2xl md:text-3xl font-bold text-white drop-shadow-lg">
              Contact Network
            </h1>
            <button 
              onClick={() => setHelpOpen(true)}
              className="p-1.5 rounded-full bg-amber-400 hover:bg-amber-300 transition-colors animate-pulse shadow-lg shadow-amber-400/50"
              title="Learn how it works - Earn GGG!"
            >
              <HelpCircle className="w-5 h-5 text-amber-900" />
            </button>
          </div>
          <p className="text-white/80 mb-2">
            Your private CRM with optional federated sharing
          </p>
          <div className="flex flex-wrap justify-center gap-3 text-xs">
            <span className="px-2 py-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/30">
              +0.05 GGG per federated contact
            </span>
            <span className="px-2 py-1 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
              +0.10 GGG per intro request
            </span>
            <span className="px-2 py-1 rounded-full bg-violet-400/20 text-violet-200 border border-violet-400/30">
              +0.25 GGG for successful meetings
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-4 md:space-y-6 px-3 md:px-6 pb-6">
        {/* Follow-Up Reminders Panel */}
        {tab === 'my-contacts' && (
          <FollowUpReminderPanel 
            contacts={myContacts}
            onContactClick={(contact) => setSelectedContact(contact)}
          />
        )}

        {/* Header Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto">
            <Link to="/Deals">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs whitespace-nowrap">
                <TrendingUp className="w-3.5 h-3.5" />
                Deals
              </Button>
            </Link>
            <Link to="/OutreachSequences">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs whitespace-nowrap">
                <Send className="w-3.5 h-3.5" />
                Outreach
              </Button>
            </Link>
            <Link to="/ImpactDashboard">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs whitespace-nowrap">
                <FileBarChart className="w-3.5 h-3.5" />
                Impact
              </Button>
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {accessRequests.length > 0 && (
              <Badge className="bg-amber-100 text-amber-700">
                {accessRequests.length} pending
              </Badge>
            )}
            <CRMExportCSV contacts={filteredContacts} />
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)} className="gap-1.5 crm-import-btn whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Import</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setBatchFederateOpen(true)} className="gap-1.5 crm-import-btn whitespace-nowrap">
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Federate</span>
            </Button>
            <Button size="sm" onClick={() => setFormOpen(true)} className="gap-1.5 bg-violet-600 hover:bg-violet-700">
              <Plus className="w-3.5 h-3.5 text-white" />
              <span className="text-white hidden sm:inline">Add</span>
            </Button>
          </div>
        </div>

        {/* Stats Bar */}
        <CRMStatsBar 
          totalContacts={myContacts.length}
          federatedCount={myContacts.filter(c => c.is_federated).length}
          contribution={myContribution}
        />

        {/* Summary Header with Cleanup & Enrich */}
        {tab === 'my-contacts' && myContacts.length > 0 && (
          <ContactSummaryHeader 
            contacts={myContacts}
            onOpenCleanup={() => setCleanupOpen(true)}
            onOpenEnrich={() => setEnrichOpen(true)}
            onOpenScoring={() => setScoringOpen(true)}
            onFilterByCategory={(cat) => setCategoryFilter(cat)}
          />
        )}

        {/* Main Content */}
        <Tabs value={tab} onValueChange={setTab}>
          <div className="space-y-3 mb-4">
            <div className="space-y-2">
              <div className="overflow-x-auto -mx-3 px-3 md:mx-0 md:px-0">
                <TabsList className="inline-flex w-auto min-w-max">
                  <TabsTrigger value="my-contacts" className="gap-1.5 text-xs md:text-sm">
                    <Lock className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">My</span> Contacts
                  </TabsTrigger>
                  <TabsTrigger value="network" className="gap-1.5 text-xs md:text-sm">
                    <Globe className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Federated</span> Network
                  </TabsTrigger>
                  <TabsTrigger value="requests" className="gap-1.5 text-xs md:text-sm">
                    <Share2 className="w-3.5 h-3.5" />
                    Requests
                    {accessRequests.length > 0 && (
                      <Badge className="ml-1 bg-rose-500 text-white text-[10px] px-1.5">{accessRequests.length}</Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="pipeline" className="gap-1.5 text-xs md:text-sm">
                    <Columns3 className="w-3.5 h-3.5" />
                    Pipeline
                  </TabsTrigger>
                  <TabsTrigger value="analytics" className="gap-1.5 text-xs md:text-sm">
                    <BarChart3 className="w-3.5 h-3.5" />
                    Analytics
                  </TabsTrigger>
                </TabsList>
              </div>
              <div className="overflow-x-auto -mx-3 px-3 md:mx-0 md:px-0">
                <TabsList className="inline-flex w-auto min-w-max">
                  <TabsTrigger value="ai-assistant" className="gap-1.5 text-xs md:text-sm">
                    <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                    AI
                  </TabsTrigger>
                  <TabsTrigger value="synchronicity" className="gap-1.5 text-xs md:text-sm">
                    <Brain className="w-3.5 h-3.5 text-amber-500" />
                    Sync
                  </TabsTrigger>
                  <TabsTrigger value="automations" className="gap-1.5 text-xs md:text-sm">
                    <Zap className="w-3.5 h-3.5" />
                    Auto
                  </TabsTrigger>
                  <TabsTrigger value="agent" className="gap-1.5 text-xs md:text-sm">
                    <Bot className="w-3.5 h-3.5 text-violet-500" />
                    Agent
                  </TabsTrigger>
                  <TabsTrigger value="pitches" className="gap-1.5 text-xs md:text-sm">
                    <FileBarChart className="w-3.5 h-3.5 text-emerald-500" />
                    Pitches
                  </TabsTrigger>
                  <TabsTrigger value="google-sync" className="gap-1.5 text-xs md:text-sm">
                    <Mail className="w-3.5 h-3.5 text-blue-500" />
                    <span className="hidden sm:inline">Google</span> Sync
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex items-center gap-2 justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  className={cn("gap-1.5 h-8 text-xs", compactCards && "bg-violet-50 border-violet-200")}
                  onClick={() => setCompactCards(!compactCards)}
                >
                  {compactCards ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {compactCards ? 'Details' : 'Simple'}
                </Button>
                <div className="flex items-center border rounded-md">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className={cn("h-8 w-8 rounded-r-none", viewMode === 'grid' && "bg-slate-100")}
                    onClick={() => setViewMode('grid')}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className={cn("h-8 w-8 rounded-l-none", viewMode === 'list' && "bg-slate-100")}
                    onClick={() => setViewMode('list')}
                  >
                    <List className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>

            {(tab === 'my-contacts' || tab === 'network' || tab === 'pipeline') && (
              <CRMFilterPanel
                filters={filters}
                onChange={setFilters}
                contactCount={filteredContacts.length}
                totalCount={sourceContacts.length}
              />
            )}
          </div>

          <TabsContent value="my-contacts">
            {loadingContacts ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} className="bg-white rounded-xl border p-4 animate-pulse">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-slate-200 rounded-full" />
                      <div className="flex-1">
                        <div className="h-4 w-32 bg-slate-200 rounded mb-2" />
                        <div className="h-3 w-24 bg-slate-100 rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-xl border">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="font-semibold text-slate-900 mb-2">
                  {filters.search ? 'No contacts found' : 'Start building your network'}
                </h3>
                <p className="text-sm text-slate-500 mb-4 max-w-md mx-auto">
                  {filters.search 
                    ? 'Try adjusting your search or filters' 
                    : 'Add contacts to your private CRM. You control what gets shared.'}
                </p>
                {!filters.search && (
                  <Button onClick={() => setFormOpen(true)} className="bg-violet-600 hover:bg-violet-700">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Contact
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className={cn(
                  viewMode === 'grid' 
                    ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                    : "space-y-2"
                )}>
                  {filteredContacts.slice(0, visibleCount).map(contact => (
                    <ContactCard 
                      key={contact.id} 
                      contact={contact} 
                      viewMode={viewMode}
                      compact={compactCards}
                      isOwner={true}
                      onEdit={() => handleEdit(contact)}
                      onClick={() => setSelectedContact(contact)}
                    />
                  ))}
                </div>
                {visibleCount < filteredContacts.length && (
                  <div className="flex justify-center pt-4">
                    <Button
                      variant="outline"
                      onClick={() => setVisibleCount(prev => prev + 50)}
                      className="gap-2"
                    >
                      Load More ({filteredContacts.length - visibleCount} remaining)
                    </Button>
                  </div>
                )}
              </>
            )}
          </TabsContent>

          <TabsContent value="network">
            <FederatedGraphView 
              contacts={filteredContacts} 
              currentUserId={currentUser?.email}
              viewMode={viewMode}
            />
          </TabsContent>

          <TabsContent value="requests">
            <AccessRequestsPanel 
              requests={accessRequests}
              currentUserId={currentUser?.email}
            />
          </TabsContent>

          <TabsContent value="pipeline">
            <PipelineKanban 
              contacts={filteredContacts}
              onClickContact={(contact) => setSelectedContact(contact)}
            />
          </TabsContent>

          <TabsContent value="analytics">
            <CRMAnalyticsPage 
              contacts={myContacts}
              emailCampaigns={[]}
            />
          </TabsContent>

          <TabsContent value="synchronicity">
            <SynchronicityEngine contacts={myContacts} currentUserId={currentUser?.email} />
          </TabsContent>

          <TabsContent value="automations">
            <AutomatedFollowUpSettings currentUserId={currentUser?.email} />
          </TabsContent>

          <TabsContent value="agent">
            <CRMResponseAgentChat contacts={myContacts} selectedContact={selectedContact} />
          </TabsContent>

          <TabsContent value="ai-assistant">
            <div className="max-w-3xl mx-auto">
              <CRMAIAssistant 
                contacts={myContacts}
                selectedContact={selectedContact}
              />
            </div>
          </TabsContent>

          <TabsContent value="pitches">
            <PitchCampaignDesigner currentUserId={currentUser?.email} />
          </TabsContent>

          <TabsContent value="google-sync">
            <GoogleSyncPanel contacts={myContacts} />
          </TabsContent>
        </Tabs>
      </div>

      <ContactFormModal 
        open={formOpen}
        onClose={handleCloseForm}
        contact={editingContact}
        currentUserId={currentUser?.email}
      />

      <ContactImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        currentUserId={currentUser?.email}
      />

      <NetworkHelpModal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
      />

      {contactId && !linkedContact.data && <div className="fixed bottom-20 right-4 z-50 border bg-card p-4 text-card-foreground" role="status">
        {linkedContact.isPending ? 'Opening contact…' : linkedContact.isError ? 'Couldn’t load the contact.' : 'This contact is no longer available.'}
        {linkedContact.isError && <Button variant="ghost" onClick={() => linkedContact.refetch()}>Retry</Button>}
        <Button variant="ghost" onClick={closeContact}>Dismiss</Button>
      </div>}
      <ContactDetailModal
        open={!!(selectedContact || linkedContact.data)}
        onClose={closeContact}
        contact={selectedContact || linkedContact.data}
        onEdit={handleEdit}
      />

      <ContactCleanupModal
        open={cleanupOpen}
        onClose={() => setCleanupOpen(false)}
        contacts={myContacts}
        currentUserId={currentUser?.email}
      />

      <ContactEnrichModal
        open={enrichOpen}
        onClose={() => setEnrichOpen(false)}
        contacts={myContacts}
      />

      <BatchFederationPanel
        open={batchFederateOpen}
        onClose={() => setBatchFederateOpen(false)}
        contacts={myContacts}
        currentUserId={currentUser?.email}
      />

      <ContactScoringEngine
        open={scoringOpen}
        onClose={() => setScoringOpen(false)}
        contacts={myContacts}
        currentUserId={currentUser?.email}
      />
    </div>
  );
}