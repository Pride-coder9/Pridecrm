import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createSeedState } from '../data/seedData';
import { getRolesForSector, getSectorConfig } from '../data/sectorsConfig';
import {
  Account,
  Activity,
  ActivityType,
  Campaign,
  ComplianceCheckItem,
  Contact,
  CRMNotification,
  CRMState,
  CRMUser,
  DealStage,
  Invoice,
  InvoiceStatus,
  KBArticle,
  Lead,
  LeadStatus,
  Opportunity,
  OpportunityType,
  Quote,
  QuoteLineItem,
  QuoteStatus,
  RoleDefinition,
  RoleId,
  SectorId,
  SectorProfile,
  Segment,
  SLAConfig,
  STAGE_PROBABILITY,
  TicketPriority,
  TicketStatus,
  WorkflowRule,
} from '../types/crm';
import {
  calculateAccountHealth,
  calculateQuoteTotals,
  getLeadComplianceRecord,
  isAccountAmlCleared,
  isLeadAmlCleared,
  isOpportunityAmlCleared,
  REFERENCE_TODAY,
} from '../utils/crmHelpers';

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface OnlinePresenceItem {
  userId: string;
  role: string;
  name: string;
}

export interface SyncInfo {
  actorName?: string;
  actorRole?: string;
  actionSummary?: string;
  timestamp?: string;
}

const SESSION_USER_KEY = 'meridian-session-user-id';

interface CRMContextValue {
  state: CRMState;
  loading: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  loggedInUser: CRMUser | null;
  authError: string | null;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  activeRole: RoleId;
  activeJourneyId: string;
  activeUser: CRMUser;
  activeSector: SectorId;
  sectorConfig: SectorProfile;
  sectorRoles: RoleDefinition[];
  setActiveJourneyId: (journeyId: string) => void;
  switchSector: (sector: SectorId, loadSampleData?: boolean) => Promise<void>;
  updateComplianceRecord: (recordId: string, status: ComplianceCheckItem['status'], notes?: string) => void;
  verifyPipelineOpportunity: (oppId: string, status: ComplianceCheckItem['status'], notes?: string) => void;
  onlinePresence: OnlinePresenceItem[];
  syncConnected: boolean;
  lastSyncInfo: SyncInfo | null;
  toasts: ToastMessage[];
  pushToast: (title: string, detail?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Sales Rep Actions
  createLead: (lead: Omit<Lead, 'id' | 'createdAt'>, followUpTask?: { title: string; dueDate: string }) => Lead;
  linkLeadToExisting: (existingId: string, existingType: 'lead' | 'contact', note: string, followUpDate?: string) => void;
  updateLeadStatus: (leadId: string, status: LeadStatus) => void;
  convertLead: (payload: {
    leadId: string;
    accountMode: 'new' | 'existing';
    existingAccountId?: string;
    accountName: string;
    industry: string;
    territory: Account['territory'];
    createOpportunity: boolean;
    opportunityName?: string;
    opportunityAmount?: number;
    opportunityCloseDate?: string;
  }) => void;
  moveOpportunityStage: (oppId: string, stage: DealStage) => void;
  createOpportunity: (opp: Omit<Opportunity, 'id' | 'createdAt' | 'probability'>) => Opportunity;
  assignOpportunityContractId: (oppId: string, contractId: string) => void;
  logActivity: (
    activity: Omit<Activity, 'id' | 'timestamp'>,
    followUpTask?: { title: string; dueDate: string }
  ) => void;
  toggleTaskComplete: (taskId: string) => void;
  saveQuote: (payload: {
    existingQuoteId?: string;
    opportunityId: string;
    accountId: string;
    contactId: string;
    lineItems: QuoteLineItem[];
    isNewVersion?: boolean;
  }) => Quote;
  sendQuote: (quoteId: string) => void;

  // Sales Manager Actions
  reassignRecords: (targetRepId: string, leadIds: string[], oppIds: string[]) => void;
  updateSalesTarget: (repId: string, quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4', amount: number) => void;
  reviewQuoteDiscount: (quoteId: string, approved: boolean, managerNotes: string) => void;

  // Marketing Actions
  saveSegment: (segment: Omit<Segment, 'id' | 'createdAt'> & { id?: string }) => void;
  launchCampaign: (
    campaign: Omit<Campaign, 'id' | 'delivered' | 'opened' | 'clicked' | 'leadsGenerated' | 'revenueAttributed'>,
    recipientCount: number
  ) => void;
  dispatchScheduledCampaign: (campaignId: string, recipientCount: number) => void;
  toggleContactUnsubscribed: (contactId: string) => void;
  createMarketingContact: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    jobTitle: string;
    companyName: string;
    country: string;
    companySize: Contact['companySize'];
  }) => void;

  // Support Agent & Manager Actions
  replyToTicket: (ticketId: string, body: string, isInternal: boolean, attachedKbId?: string) => void;
  resolveTicket: (ticketId: string) => void;
  submitTicketCSAT: (ticketId: string, score: number) => void;
  updateTicketStatusOrPriority: (
    ticketId: string,
    updates: { status?: TicketStatus; priority?: TicketPriority; assigneeId?: string }
  ) => void;
  flagKBOutdated: (kbId: string, reason: string) => void;
  saveKBArticle: (article: Omit<KBArticle, 'id' | 'updatedAt' | 'helpfulCount' | 'outdatedFlagged'> & { id?: string }) => void;
  updateSLAConfig: (config: SLAConfig, applyToOpenTickets: boolean) => void;
  scheduleAgentCoaching: (agentId: string) => void;

  // Account Manager Actions
  logAccountOutreach: (accountId: string, notes: string, followUpDate?: string) => void;
  createRenewalOpportunity: (accountId: string) => void;
  createUpsellOpportunity: (accountId: string, productId: string) => void;

  // Admin Actions
  saveUser: (user: Omit<CRMUser, 'id'> & { id?: string; sendWelcomeLink?: boolean }) => void;
  toggleUserActive: (userId: string) => void;
  saveWorkflow: (workflow: WorkflowRule) => void;
  toggleWorkflowActive: (workflowId: string) => void;
  importLeadsFromCSV: (rows: Omit<Lead, 'id' | 'createdAt'>[]) => void;

  // Finance Actions
  updateInvoiceStatus: (invoiceId: string, status: InvoiceStatus, paidAmount: number) => void;
  alertAccountManagerForInvoice: (invoiceId: string) => void;
}

const CRMContext = createContext<CRMContextValue | null>(null);

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<CRMState>(() => createSeedState());
  const stateRef = useRef<CRMState>(state);
  stateRef.current = state;

  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('meridian-theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  const [loggedInUserId, setLoggedInUserId] = useState<string | null>('usr-mk-1');
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeJourneyId, setActiveJourneyIdState] = useState<string>('mk-campaigns');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [onlinePresence, setOnlinePresence] = useState<OnlinePresenceItem[]>([]);
  const [syncConnected, setSyncConnected] = useState(false);
  const [lastSyncInfo, setLastSyncInfo] = useState<SyncInfo | null>(null);

  const hydratedRef = useRef(false);
  const clientIdRef = useRef<string>(`cli-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const lastServerVersionRef = useRef<string>('');
  const seenSyncNoncesRef = useRef<Set<string>>(new Set());
  const channelRef = useRef<BroadcastChannel | null>(null);

  const activeSector: SectorId = 'business';
  const sectorConfig = useMemo(() => getSectorConfig('business'), []);
  const sectorRoles = useMemo(() => getRolesForSector('business'), []);

  const marketingUser = useMemo(() => {
    return (
      state.users.find((u) => u.role === RoleId.MARKETING && u.active) ||
      state.users.find((u) => u.id === 'usr-mk-1') ||
      state.users[0]
    );
  }, [state.users]);

  const loggedInUser = marketingUser;
  const activeRole: RoleId = RoleId.MARKETING;
  const activeUser: CRMUser = marketingUser;

  const actorRef = useRef<{ name: string; role: RoleId }>({
    name: activeUser?.name || 'Clara Chen',
    role: RoleId.MARKETING,
  });
  actorRef.current = {
    name: activeUser?.name || 'Clara Chen',
    role: RoleId.MARKETING,
  };

  // Sync theme to documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('meridian-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const pushToast = useCallback((title: string, detail?: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, detail, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load persisted state from Express backend on mount (ensuring Business dataset)
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/crm/state', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && data?.initialized && data?.state) {
            const loaded = data.state as CRMState;
            if ((loaded.sector || 'business') !== 'business') {
              const businessSeed = createSeedState('business');
              stateRef.current = businessSeed;
              setState(businessSeed);
              const putRes = await fetch('/api/crm/state', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ state: businessSeed, clientId: clientIdRef.current }),
              });
              if (putRes.ok) {
                const putData = await putRes.json();
                if (putData.serverId && typeof putData.revision === 'number') {
                  lastServerVersionRef.current = `${putData.serverId}:${putData.revision}`;
                }
              }
            } else {
              stateRef.current = loaded;
              setState(loaded);
              if (data.serverId && typeof data.revision === 'number') {
                lastServerVersionRef.current = `${data.serverId}:${data.revision}`;
              }
            }
          }
        } else if (res.status === 404) {
          const initial = createSeedState('business');
          stateRef.current = initial;
          setState(initial);
          const putRes = await fetch('/api/crm/state', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ state: initial, clientId: clientIdRef.current }),
          });
          if (putRes.ok) {
            const putData = await putRes.json();
            if (putData.serverId && typeof putData.revision === 'number') {
              lastServerVersionRef.current = `${putData.serverId}:${putData.revision}`;
            }
          }
        }
      } catch (err) {
        console.warn('Backend state fetch fallback to seed:', err);
      } finally {
        if (!cancelled) {
          hydratedRef.current = true;
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep activeJourneyId strictly scoped to Business Marketing tabs
  useEffect(() => {
    const roleDef = sectorRoles.find((r) => r.id === RoleId.MARKETING);
    if (!roleDef || roleDef.journeys.length === 0) return;
    const allowed = roleDef.journeys.some((j) => j.id === activeJourneyId);
    if (!allowed) {
      setActiveJourneyIdState(roleDef.journeys[0].id);
    }
  }, [activeJourneyId, sectorRoles]);

  const setActiveJourneyId = useCallback(
    (journeyId: string) => {
      const roleDef = sectorRoles.find((r) => r.id === RoleId.MARKETING);
      if (roleDef?.journeys.some((j) => j.id === journeyId)) {
        setActiveJourneyIdState(journeyId);
      }
    },
    [sectorRoles]
  );

  const applyRemoteSync = useCallback(
    (payload: {
      serverId?: string;
      revision?: number;
      syncNonce?: string | null;
      clientId?: string | null;
      actorName?: string | null;
      actorRole?: string | null;
      actionSummary?: string | null;
      state?: CRMState;
      timestamp?: string;
    }) => {
      if (payload.serverId && typeof payload.revision === 'number') {
        lastServerVersionRef.current = `${payload.serverId}:${payload.revision}`;
      }
      if (payload.clientId && payload.clientId === clientIdRef.current) {
        return;
      }
      if (payload.syncNonce) {
        if (seenSyncNoncesRef.current.has(payload.syncNonce)) {
          return;
        }
        seenSyncNoncesRef.current.add(payload.syncNonce);
        if (seenSyncNoncesRef.current.size > 100) {
          const first = seenSyncNoncesRef.current.values().next().value;
          if (first) seenSyncNoncesRef.current.delete(first);
        }
      }
      if (payload.state) {
        stateRef.current = payload.state;
        setState(payload.state);
      }
      if (payload.actionSummary) {
        const nextSectorRoles = getRolesForSector(payload.state?.sector || stateRef.current.sector || 'business');
        const roleDef = nextSectorRoles.find((r) => r.id === payload.actorRole);
        setLastSyncInfo({
          actorName: payload.actorName || undefined,
          actorRole: roleDef?.shortLabel || payload.actorRole || undefined,
          actionSummary: payload.actionSummary,
          timestamp: payload.timestamp,
        });
        pushToast(
          `Live sync · ${payload.actorName || 'Teammate'}`,
          `${roleDef ? `${roleDef.shortLabel}: ` : ''}${payload.actionSummary}`,
          'info'
        );
      }
    },
    [pushToast]
  );

  // Multi-transport Real-time Sync: BroadcastChannel (instant same-browser tabs) + SSE + Revision Resync
  useEffect(() => {
    let disposed = false;

    // 1. BroadcastChannel for instant 0ms same-browser cross-tab sync
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('meridian-crm-sync');
      channelRef.current = bc;
      bc.onmessage = (event) => {
        if (disposed || !event?.data) return;
        applyRemoteSync(event.data);
      };
    }

    // 2. Server-Sent Events (SSE) for cross-browser / cross-device push
    let source: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      const params = new URLSearchParams();
      if (loggedInUser) {
        params.set('userId', loggedInUser.id);
        params.set('role', loggedInUser.role);
        params.set('name', loggedInUser.name);
      }
      const query = params.toString();
      const url = query ? `/api/crm/events?${query}` : '/api/crm/events';
      source = new EventSource(url);

      source.addEventListener('connected', (event) => {
        setSyncConnected(true);
        try {
          const data = JSON.parse((event as MessageEvent).data);
          if (Array.isArray(data.presence)) {
            setOnlinePresence(data.presence);
          }
          if (data.serverId && typeof data.revision === 'number') {
            const incomingVer = `${data.serverId}:${data.revision}`;
            if (lastServerVersionRef.current && lastServerVersionRef.current !== incomingVer) {
              fetch('/api/crm/state', { cache: 'no-store' })
                .then((r) => (r.ok ? r.json() : null))
                .then((st) => {
                  if (!disposed && st?.initialized && st?.state) {
                    applyRemoteSync({
                      serverId: st.serverId,
                      revision: st.revision,
                      state: st.state,
                      ...(st.lastSync || {}),
                    });
                  }
                })
                .catch(() => {});
            } else {
              lastServerVersionRef.current = incomingVer;
            }
          }
        } catch {
          // ignore parse errors
        }
      });

      source.addEventListener('presence', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data);
          if (Array.isArray(data.presence)) {
            setOnlinePresence(data.presence);
          }
        } catch {
          // ignore parse errors
        }
      });

      source.addEventListener('state-sync', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data);
          applyRemoteSync(data);
        } catch {
          // ignore parse errors
        }
      });

      source.onerror = () => {
        setSyncConnected(false);
      };
    }

    // 3. Lightweight Revision Check (handles proxy SSE buffering & backgrounded tabs)
    const checkRevision = async () => {
      if (disposed || !hydratedRef.current) return;
      try {
        const res = await fetch('/api/crm/revision', { cache: 'no-store' });
        if (!res.ok) return;
        const revData = await res.json();
        setSyncConnected(true);
        if (Array.isArray(revData.presence)) {
          setOnlinePresence(revData.presence);
        }
        const serverVer = `${revData.serverId}:${revData.revision}`;
        if (revData.serverId && serverVer !== lastServerVersionRef.current) {
          if (revData.lastSync?.clientId === clientIdRef.current) {
            lastServerVersionRef.current = serverVer;
            return;
          }
          const stRes = await fetch('/api/crm/state', { cache: 'no-store' });
          if (stRes.ok) {
            const st = await stRes.json();
            if (!disposed && st?.initialized && st?.state) {
              applyRemoteSync({
                serverId: st.serverId,
                revision: st.revision,
                state: st.state,
                ...(st.lastSync || {}),
              });
            }
          }
        }
      } catch {
        // ignore transient errors
      }
    };

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkRevision();
      }
    };

    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const revTimer = setInterval(checkRevision, 2500);

    return () => {
      disposed = true;
      clearInterval(revTimer);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      if (source) {
        source.close();
      }
      if (bc) {
        bc.close();
        if (channelRef.current === bc) {
          channelRef.current = null;
        }
      }
      setSyncConnected(false);
    };
  }, [loggedInUser?.id, loggedInUser?.role, loggedInUser?.name, applyRemoteSync]);

  const persistState = useCallback(
    (updater: (prev: CRMState) => CRMState, actionSummary?: string | ((next: CRMState) => string)) => {
      const next = updater(stateRef.current);
      stateRef.current = next;
      setState(next);
      const resolvedSummary = typeof actionSummary === 'function' ? actionSummary(next) : actionSummary;
      const syncNonce = `${clientIdRef.current}:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`;
      const timestamp = new Date().toISOString();

      if (channelRef.current) {
        try {
          channelRef.current.postMessage({
            syncNonce,
            clientId: clientIdRef.current,
            actorName: actorRef.current.name,
            actorRole: actorRef.current.role,
            actionSummary: resolvedSummary || null,
            state: next,
            timestamp,
          });
        } catch {
          // ignore channel errors
        }
      }

      if (hydratedRef.current) {
        fetch('/api/crm/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            state: next,
            syncNonce,
            clientId: clientIdRef.current,
            actorName: actorRef.current.name,
            actorRole: actorRef.current.role,
            actionSummary: resolvedSummary || null,
          }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.serverId && typeof data.revision === 'number') {
              lastServerVersionRef.current = `${data.serverId}:${data.revision}`;
            }
          })
          .catch((err) => console.warn('State persist failed:', err));
      }
    },
    []
  );

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          setAuthError(data?.error || 'Unable to sign in with those credentials.');
          return false;
        }
        const user = data.user as CRMUser;
        if (!stateRef.current.users.some((u) => u.id === user.id)) {
          const nextState = { ...stateRef.current, users: [user, ...stateRef.current.users] };
          stateRef.current = nextState;
          setState(nextState);
        }
        try {
          sessionStorage.setItem(SESSION_USER_KEY, user.id);
        } catch {
          // ignore
        }
        setLoggedInUserId(user.id);
        const currentRoles = getRolesForSector(stateRef.current.sector || 'business');
        const roleDef = currentRoles.find((r) => r.id === user.role);
        if (roleDef && roleDef.journeys.length > 0) {
          setActiveJourneyIdState(roleDef.journeys[0].id);
        }
        pushToast(`Signed in as ${user.name}`, `Workspace locked to ${roleDef?.label || user.role}.`, 'success');
        return true;
      } catch {
        setAuthError('Network error while contacting authentication service.');
        return false;
      }
    },
    [pushToast]
  );

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_USER_KEY);
    } catch {
      // ignore
    }
    setLoggedInUserId(null);
    setAuthError(null);
  }, []);

  const switchSector = useCallback(
    async (sector: SectorId, loadSampleData = true) => {
      const targetConfig = getSectorConfig(sector);
      persistState(
        (prev) => {
          if (loadSampleData) {
            return createSeedState(sector, prev.users);
          }
          let complianceRecords = prev.complianceRecords || [];
          if (sector === 'banking') {
            const existingOppIds = new Set(complianceRecords.map((r) => r.opportunityId).filter(Boolean));
            const existingAccIds = new Set(complianceRecords.map((r) => r.accountId).filter(Boolean));
            const queuedForOpps: ComplianceCheckItem[] = prev.opportunities
              .filter(
                (o) =>
                  o.stage !== DealStage.CLOSED_WON &&
                  o.stage !== DealStage.CLOSED_LOST &&
                  !existingOppIds.has(o.id) &&
                  !existingAccIds.has(o.accountId)
              )
              .map((o, i) => {
                const acc = prev.accounts.find((a) => a.id === o.accountId);
                return {
                  id: `cmp-sec-${Date.now()}-${i}`,
                  referenceCode: `AML-2026-${Math.floor(600 + i)}`,
                  entityName: acc?.name || o.name,
                  accountId: o.accountId,
                  opportunityId: o.id,
                  category: o.amount >= 50000 ? 'Enhanced Due Diligence (EDD) & Mandate Check' : 'Mandate AML / KYC Screening',
                  riskLevel: o.amount >= 50000 ? 'High' : 'Medium',
                  status: 'Pending Review',
                  dueDate: o.closeDate || '2026-11-28',
                  assignedToId: o.ownerId,
                  notes: `Queued automatically upon switching to Banking mode for open pipeline deal "${o.name}".`,
                };
              });
            complianceRecords = [...queuedForOpps, ...complianceRecords];
          }
          return {
            ...prev,
            sector,
            complianceRecords,
          };
        },
        `Switched CRM sector to ${targetConfig.name}${loadSampleData ? ' (with sector dataset)' : ''}`
      );
      pushToast(
        `${targetConfig.shortName} Sector Active`,
        loadSampleData
          ? `Loaded tailored ${targetConfig.shortName} tabs, workflows, and curated dataset across all roles.`
          : `Updated role tabs and pricing policy to ${targetConfig.name}.`,
        'success'
      );
    },
    [persistState, pushToast]
  );

  const updateComplianceRecord = useCallback(
    (recordId: string, status: ComplianceCheckItem['status'], notes?: string) => {
      const target = stateRef.current.complianceRecords?.find((r) => r.id === recordId);
      persistState(
        (prev) => ({
          ...prev,
          complianceRecords: (prev.complianceRecords || []).map((rec) =>
            rec.id === recordId
              ? { ...rec, status, notes: notes !== undefined ? notes : rec.notes }
              : rec
          ),
        }),
        `Updated compliance check ${target?.referenceCode || recordId} to ${status}`
      );
      pushToast('Compliance record updated', `${target?.referenceCode || 'Check'} marked as ${status}.`, 'success');
    },
    [persistState, pushToast]
  );

  const verifyPipelineOpportunity = useCallback(
    (oppId: string, status: ComplianceCheckItem['status'], notes?: string) => {
      const targetOpp = stateRef.current.opportunities.find((o) => o.id === oppId);
      if (!targetOpp) return;
      const targetAcc = stateRef.current.accounts.find((a) => a.id === targetOpp.accountId);
      persistState(
        (prev) => {
          const existingList = prev.complianceRecords || [];
          const hasOppMatch = existingList.some((r) => r.opportunityId === oppId);
          const hasAccMatch = existingList.some((r) => r.accountId === targetOpp.accountId);

          if (hasOppMatch) {
            return {
              ...prev,
              complianceRecords: existingList.map((rec) =>
                rec.opportunityId === oppId
                  ? { ...rec, status, notes: notes !== undefined ? notes : rec.notes }
                  : rec
              ),
            };
          }

          if (hasAccMatch && status === 'Verified') {
            return {
              ...prev,
              complianceRecords: existingList.map((rec) =>
                rec.accountId === targetOpp.accountId && !rec.opportunityId
                  ? { ...rec, status, notes: notes !== undefined ? notes : rec.notes }
                  : rec
              ),
            };
          }

          const newCheck: ComplianceCheckItem = {
            id: `cmp-opp-${Date.now()}`,
            referenceCode: `AML-2026-${Math.floor(600 + Math.random() * 399)}`,
            entityName: targetAcc?.name || targetOpp.name,
            accountId: targetOpp.accountId,
            opportunityId: targetOpp.id,
            category: targetOpp.amount >= 50000 ? 'Enhanced Due Diligence (EDD) & Mandate Check' : 'Mandate AML / KYC Screening',
            riskLevel: targetOpp.amount >= 50000 ? 'High' : 'Medium',
            status,
            dueDate: targetOpp.closeDate || '2026-11-28',
            assignedToId: targetOpp.ownerId,
            notes:
              notes !== undefined
                ? notes
                : status === 'Verified'
                  ? `Verified AML/KYC clearance for pipeline opportunity "${targetOpp.name}".`
                  : `AML/KYC screening ${status.toLowerCase()} for pipeline opportunity "${targetOpp.name}".`,
          };
          return {
            ...prev,
            complianceRecords: [newCheck, ...existingList],
          };
        },
        `Updated pipeline deal AML/KYC status for ${targetOpp.name} to ${status}`
      );
      pushToast(
        'Pipeline deal screening updated',
        `${targetOpp.name} marked as ${status} in AML / KYC Screening Queue.`,
        status === 'Verified' ? 'success' : status === 'Action Required' ? 'danger' : 'info'
      );
    },
    [persistState, pushToast]
  );

  const resetDemoData = useCallback(async () => {
    const fresh = createSeedState('business');
    stateRef.current = fresh;
    setState(fresh);
    const syncNonce = `${clientIdRef.current}:${Date.now()}:${Math.random().toString(36).slice(2, 6)}`;
    const timestamp = new Date().toISOString();

    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          syncNonce,
          clientId: clientIdRef.current,
          actorName: actorRef.current.name,
          actorRole: actorRef.current.role,
          actionSummary: 'Reset Business Marketing workspace to initial sample data',
          state: fresh,
          timestamp,
        });
      } catch {
        // ignore
      }
    }

    const res = await fetch('/api/crm/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        state: fresh,
        syncNonce,
        clientId: clientIdRef.current,
        actorName: actorRef.current.name,
        actorRole: actorRef.current.role,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.serverId && typeof data.revision === 'number') {
        lastServerVersionRef.current = `${data.serverId}:${data.revision}`;
      }
    }
    pushToast(
      'Marketing workspace reset',
      'Business Marketing campaigns, segments, and contacts restored across tabs.',
      'info'
    );
  }, [pushToast]);

  const markNotificationRead = useCallback(
    (id: string) => {
      persistState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    },
    [persistState]
  );

  const markAllNotificationsRead = useCallback(() => {
    persistState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !n.targetRole || n.targetRole === actorRef.current.role ? { ...n, read: true } : n
      ),
    }));
  }, [persistState]);

  const addNotification = (
    notifications: CRMNotification[],
    item: Omit<CRMNotification, 'id' | 'createdAt' | 'read'>
  ): CRMNotification[] => [
    {
      ...item,
      id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
      read: false,
    },
    ...notifications,
  ];

  // ---------------- SALES REP ACTIONS ----------------
  const createLead: CRMContextValue['createLead'] = useCallback(
    (leadInput, followUpTask) => {
      const newLead: Lead = {
        ...leadInput,
        id: `lead-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      persistState(
        (prev) => {
          const isBanking = (prev.sector || 'business') === 'banking';
          const tasks = [...prev.tasks];
          if (followUpTask && followUpTask.title.trim()) {
            tasks.unshift({
              id: `tsk-${Date.now()}`,
              title: followUpTask.title,
              dueDate: followUpTask.dueDate || REFERENCE_TODAY,
              completed: false,
              ownerId: newLead.ownerId,
              relatedType: 'Lead',
              relatedId: newLead.id,
              relatedLabel: `${newLead.firstName} ${newLead.lastName} (${newLead.company})`,
              createdAt: new Date().toISOString(),
            });
          }

          let complianceRecords = prev.complianceRecords || [];
          if (isBanking) {
            const newCompliance: ComplianceCheckItem = {
              id: `cmp-bnk-${Date.now()}`,
              referenceCode: `KYC-2026-${Math.floor(500 + Math.random() * 499)}`,
              entityName: newLead.company,
              leadId: newLead.id,
              category: newLead.estDealValue >= 50000 ? 'Enhanced Due Diligence (EDD) & Sanctions' : 'UBO & PEP Screening',
              riskLevel: newLead.estDealValue >= 50000 ? 'High' : 'Medium',
              status: 'Pending Review',
              dueDate: newLead.followUpDate || '2026-11-28',
              assignedToId: newLead.ownerId,
              notes: 'Auto-queued upon KYC prospect onboarding. AML/KYC verification required prior to client conversion.',
            };
            complianceRecords = [newCompliance, ...complianceRecords];
          }

          let notifications =
            newLead.estDealValue >= 50000
              ? addNotification(prev.notifications, {
                  title: 'High-Value Lead Captured',
                  message: `${newLead.firstName} ${newLead.lastName} (${newLead.company}) — est. $${newLead.estDealValue.toLocaleString()}.`,
                  targetRole: RoleId.SALES_MANAGER,
                  severity: 'info',
                })
              : prev.notifications;

          if (isBanking) {
            notifications = addNotification(notifications, {
              title: `AML / KYC Screening Queued: ${newLead.company}`,
              message: `Complete AML/KYC screening for ${newLead.firstName} ${newLead.lastName} before converting to an Institutional Client.`,
              targetRole: RoleId.SALES_REP,
              severity: 'warning',
            });
          }

          return {
            ...prev,
            leads: [newLead, ...prev.leads],
            tasks,
            complianceRecords,
            notifications,
          };
        },
        `Captured lead ${newLead.firstName} ${newLead.lastName} (${newLead.company})`
      );
      const isBanking = (stateRef.current.sector || 'business') === 'banking';
      pushToast(
        isBanking ? 'Prospect onboarded & queued for AML/KYC' : 'Lead captured',
        isBanking
          ? `${newLead.company} queued in AML / KYC Screening Queue. Verify clearance before conversion.`
          : `${newLead.firstName} ${newLead.lastName} assigned as New.`,
        isBanking ? 'warning' : 'success'
      );
      return newLead;
    },
    [persistState, pushToast]
  );

  const linkLeadToExisting: CRMContextValue['linkLeadToExisting'] = useCallback(
    (existingId, existingType, note, followUpDate) => {
      persistState(
        (prev) => {
          const tasks = [...prev.tasks];
          if (followUpDate) {
            tasks.unshift({
              id: `tsk-${Date.now()}`,
              title: `Follow up on duplicate inquiry: ${note || 'Review inquiry'}`,
              dueDate: followUpDate,
              completed: false,
              ownerId: activeUser.id,
              relatedType: existingType === 'lead' ? 'Lead' : 'Contact',
              relatedId: existingId,
              relatedLabel: existingType === 'lead' ? 'Existing Lead' : 'Existing Contact',
              createdAt: new Date().toISOString(),
            });
          }
          if (existingType === 'lead') {
            return {
              ...prev,
              leads: prev.leads.map((l) =>
                l.id === existingId
                  ? {
                      ...l,
                      notes: `${l.notes}\n[Linked Inquiry ${REFERENCE_TODAY}]: ${note}`.trim(),
                      followUpDate: followUpDate || l.followUpDate,
                    }
                  : l
              ),
              tasks,
            };
          }
          return {
            ...prev,
            activities: [
              {
                id: `act-${Date.now()}`,
                type: ActivityType.EMAIL,
                subject: 'Linked Duplicate Lead Inquiry',
                outcome: 'Needs Follow-Up',
                durationMinutes: 5,
                notes: note || 'Inbound inquiry linked to existing contact.',
                timestamp: new Date().toISOString(),
                ownerId: activeUser.id,
                contactId: existingId,
              },
              ...prev.activities,
            ],
            tasks,
          };
        },
        'Linked inbound duplicate inquiry to existing record'
      );
      pushToast('Linked to existing record', 'Inquiry note and follow-up attached without creating a duplicate.', 'info');
    },
    [activeUser.id, persistState, pushToast]
  );

  const updateLeadStatus: CRMContextValue['updateLeadStatus'] = useCallback(
    (leadId, status) => {
      const target = stateRef.current.leads.find((l) => l.id === leadId);
      persistState(
        (prev) => ({
          ...prev,
          leads: prev.leads.map((l) => (l.id === leadId ? { ...l, status } : l)),
        }),
        `Updated lead ${target ? `${target.firstName} ${target.lastName}` : leadId} status to ${status}`
      );
      pushToast('Lead status updated', `Marked as ${status}.`, 'info');
    },
    [persistState, pushToast]
  );

  const convertLead: CRMContextValue['convertLead'] = useCallback(
    (payload) => {
      const current = stateRef.current;
      const targetLead = current.leads.find((l) => l.id === payload.leadId);
      if (!targetLead) return;

      if ((current.sector || 'business') === 'banking' && !isLeadAmlCleared(current, targetLead)) {
        const existingCheck = getLeadComplianceRecord(current, targetLead);
        if (!existingCheck) {
          persistState((prev) => {
            const newCheck: ComplianceCheckItem = {
              id: `cmp-bnk-${Date.now()}`,
              referenceCode: `KYC-2026-${Math.floor(500 + Math.random() * 499)}`,
              entityName: targetLead.company,
              leadId: targetLead.id,
              category: 'UBO & PEP Screening',
              riskLevel: targetLead.estDealValue >= 50000 ? 'High' : 'Medium',
              status: 'Pending Review',
              dueDate: targetLead.followUpDate || '2026-11-28',
              assignedToId: targetLead.ownerId,
              notes: 'Queued for mandatory AML/KYC screening prior to client conversion.',
            };
            return {
              ...prev,
              complianceRecords: [newCheck, ...(prev.complianceRecords || [])],
            };
          });
        }
        pushToast(
          'AML / KYC Screening Required',
          `${targetLead.company} must be Verified in the AML / KYC Screening Queue before conversion.`,
          'danger'
        );
        return;
      }

      persistState(
        (prev) => {
          const lead = prev.leads.find((l) => l.id === payload.leadId);
          if (!lead) return prev;

          let accountId = payload.existingAccountId || '';
          const accounts = [...prev.accounts];

          if (payload.accountMode === 'new' || !accountId) {
            accountId = `acc-${Date.now()}`;
            const isBanking = (prev.sector || 'business') === 'banking';
            const isGov = (prev.sector || 'business') === 'government';
            const newAccount: Account = {
              id: accountId,
              name: payload.accountName || lead.company,
              industry: payload.industry || lead.industry || 'Technology',
              territory: payload.territory,
              country: payload.territory === 'East Africa' ? 'Uganda' : payload.territory === 'EMEA' ? 'Germany' : 'United States',
              companySize: '51-200',
              plan: 'Growth',
              mrr: 0,
              ltv: 0,
              npsScore: 50,
              ownedProductIds: [prev.products[0]?.id || 'prd-core'],
              contractId: `${isBanking ? 'CIF' : isGov ? 'AWD' : 'CTR'}-2026-${Math.floor(100 + Math.random() * 899)}`,
              contractValue: payload.opportunityAmount || lead.estDealValue,
              contractEndDate: '2027-11-19',
              ownerId: 'usr-am-1',
              lastActivityDate: new Date().toISOString(),
              healthScore: 82,
              healthFactors: {
                productUsage: 80,
                openTicketsScore: 95,
                lastActivityScore: 95,
                npsContribution: 75,
                paymentStanding: 85,
              },
            };
            accounts.unshift(newAccount);
          }

          const contactId = `cnt-${Date.now()}`;
          const newContact: Contact = {
            id: contactId,
            firstName: lead.firstName,
            lastName: lead.lastName,
            email: lead.email,
            phone: lead.phone,
            jobTitle: lead.jobTitle || 'Decision Maker',
            accountId,
            country: payload.territory === 'East Africa' ? 'Uganda' : payload.territory === 'EMEA' ? 'Germany' : 'United States',
            companySize: '51-200',
            unsubscribed: false,
            lastActivityDate: new Date().toISOString(),
            ownerId: lead.ownerId,
          };

          const opportunities = [...prev.opportunities];
          let createdOppId: string | undefined;
          if (payload.createOpportunity) {
            createdOppId = `opp-${Date.now()}`;
            opportunities.unshift({
              id: createdOppId,
              name: payload.opportunityName || `${payload.accountName || lead.company} — Core Rollout`,
              accountId,
              contactId,
              ownerId: lead.ownerId,
              stage: DealStage.QUALIFICATION,
              probability: STAGE_PROBABILITY[DealStage.QUALIFICATION],
              amount: payload.opportunityAmount ?? lead.estDealValue,
              discountPercent: 0,
              closeDate: payload.opportunityCloseDate || '2026-12-20',
              quarter: 'Q4',
              type: OpportunityType.NEW_BUSINESS,
              territory: payload.territory,
              createdAt: new Date().toISOString(),
            });
          }

          const complianceRecords = (prev.complianceRecords || []).map((rec) =>
            rec.leadId === lead.id || rec.entityName.toLowerCase() === lead.company.toLowerCase()
              ? { ...rec, accountId }
              : rec
          );

          let notifications = prev.notifications;
          notifications = addNotification(notifications, {
            title: `Lead Converted: ${payload.accountName || lead.company}`,
            message: `${lead.firstName} ${lead.lastName} converted${payload.createOpportunity ? ' with a new Opportunity in pipeline' : ''}.`,
            targetRole: RoleId.ACCOUNT_MANAGER,
            severity: 'success',
          });

          return {
            ...prev,
            accounts,
            contacts: [newContact, ...prev.contacts],
            opportunities,
            complianceRecords,
            notifications,
            leads: prev.leads.map((l) =>
              l.id === lead.id
                ? {
                    ...l,
                    status: LeadStatus.CONVERTED,
                    convertedAccountId: accountId,
                    convertedContactId: contactId,
                    convertedOpportunityId: createdOppId,
                  }
                : l
            ),
          };
        },
        `Converted lead ${targetLead ? `${targetLead.firstName} ${targetLead.lastName}` : payload.accountName}`
      );
      pushToast(
        'Lead converted',
        payload.createOpportunity
          ? 'Created linked Account, Contact, and Opportunity.'
          : 'Created linked Account and Contact (Opportunity skipped).',
        'success'
      );
    },
    [persistState, pushToast]
  );

  const moveOpportunityStage: CRMContextValue['moveOpportunityStage'] = useCallback(
    (oppId, stage) => {
      const current = stateRef.current;
      const targetOpp = current.opportunities.find((o) => o.id === oppId);
      if (
        targetOpp &&
        stage === DealStage.CLOSED_WON &&
        (current.sector || 'business') === 'banking' &&
        !isOpportunityAmlCleared(current, targetOpp)
      ) {
        const acc = current.accounts.find((a) => a.id === targetOpp.accountId);
        pushToast(
          'AML / KYC Hold Active',
          `${acc?.name || targetOpp.name} must be Verified in AML / KYC Screening Queue before closing this mandate.`,
          'danger'
        );
        return;
      }
      persistState(
        (prev) => {
          const opp = prev.opportunities.find((o) => o.id === oppId);
          if (!opp) return prev;
          let accounts = prev.accounts;
          let notifications = prev.notifications;
          if (stage === DealStage.CLOSED_WON && opp.type === OpportunityType.UPSELL && opp.upsellProductId) {
            accounts = prev.accounts.map((acc) => {
              if (acc.id !== opp.accountId) return acc;
              const owned = acc.ownedProductIds.includes(opp.upsellProductId!)
                ? acc.ownedProductIds
                : [...acc.ownedProductIds, opp.upsellProductId!];
              return {
                ...acc,
                ownedProductIds: owned,
                mrr: acc.mrr + Math.round(opp.amount / 12),
                ltv: acc.ltv + opp.amount,
              };
            });
          }
          if (stage === DealStage.CLOSED_WON) {
            notifications = addNotification(notifications, {
              title: `Deal Closed Won: ${opp.name}`,
              message: `$${opp.amount.toLocaleString()} won — verify Contract ID for Revenue Recognition.`,
              targetRole: RoleId.FINANCE,
              severity: 'success',
            });
            notifications = addNotification(notifications, {
              title: `New Closed Won Deal: ${opp.name}`,
              message: `$${opp.amount.toLocaleString()} added to won revenue (${opp.territory}).`,
              targetRole: RoleId.EXECUTIVE,
              severity: 'success',
            });
          }
          return {
            ...prev,
            accounts,
            notifications,
            opportunities: prev.opportunities.map((o) =>
              o.id === oppId ? { ...o, stage, probability: STAGE_PROBABILITY[stage] } : o
            ),
          };
        },
        `Moved deal ${targetOpp?.name || oppId} to ${stage}`
      );
      pushToast('Stage updated', `Opportunity moved to ${stage} (${STAGE_PROBABILITY[stage]}%).`, 'success');
    },
    [persistState, pushToast]
  );

  const createOpportunity: CRMContextValue['createOpportunity'] = useCallback(
    (oppInput) => {
      const created: Opportunity = {
        ...oppInput,
        id: `opp-${Date.now()}`,
        probability: STAGE_PROBABILITY[oppInput.stage],
        createdAt: new Date().toISOString(),
      };
      persistState(
        (prev) => {
          const isBanking = (prev.sector || 'business') === 'banking';
          let complianceRecords = prev.complianceRecords || [];
          let notifications = prev.notifications;
          if (isBanking && created.stage !== DealStage.CLOSED_WON && !isAccountAmlCleared(prev, created.accountId)) {
            const existingUnlinked = complianceRecords.find(
              (r) => r.accountId === created.accountId && !r.opportunityId && r.status !== 'Verified'
            );
            if (existingUnlinked) {
              complianceRecords = complianceRecords.map((r) =>
                r.id === existingUnlinked.id ? { ...r, opportunityId: created.id } : r
              );
            } else {
              const acc = prev.accounts.find((a) => a.id === created.accountId);
              const newCheck: ComplianceCheckItem = {
                id: `cmp-opp-${Date.now()}`,
                referenceCode: `AML-2026-${Math.floor(600 + Math.random() * 399)}`,
                entityName: acc?.name || created.name,
                accountId: created.accountId,
                opportunityId: created.id,
                category: created.amount >= 50000 ? 'Enhanced Due Diligence (EDD) & Mandate Check' : 'Mandate AML / KYC Screening',
                riskLevel: created.amount >= 50000 ? 'High' : 'Medium',
                status: 'Pending Review',
                dueDate: created.closeDate || '2026-11-28',
                assignedToId: created.ownerId,
                notes: `Auto-queued for pipeline mandate "${created.name}". Verify AML/KYC clearance before closing.`,
              };
              complianceRecords = [newCheck, ...complianceRecords];
            }
            notifications = addNotification(notifications, {
              title: `Pipeline Mandate Queued for AML/KYC: ${created.name}`,
              message: `Verify client AML/KYC clearance in the AML / KYC Screening Queue before closing.`,
              targetRole: RoleId.SALES_REP,
              severity: 'warning',
            });
          }
          return {
            ...prev,
            opportunities: [created, ...prev.opportunities],
            complianceRecords,
            notifications,
          };
        },
        `Created opportunity ${created.name} ($${created.amount.toLocaleString()})`
      );
      pushToast('Opportunity created', `${created.name} added to pipeline.`, 'success');
      return created;
    },
    [persistState, pushToast]
  );

  const assignOpportunityContractId: CRMContextValue['assignOpportunityContractId'] = useCallback(
    (oppId, contractId) => {
      const targetOpp = stateRef.current.opportunities.find((o) => o.id === oppId);
      persistState(
        (prev) => ({
          ...prev,
          opportunities: prev.opportunities.map((o) => (o.id === oppId ? { ...o, contractId } : o)),
        }),
        `Assigned Contract ID ${contractId} to ${targetOpp?.name || oppId}`
      );
      pushToast('Contract ID updated', `Assigned ${contractId} for revenue recognition.`, 'success');
    },
    [persistState, pushToast]
  );

  const logActivity: CRMContextValue['logActivity'] = useCallback(
    (activityInput, followUpTask) => {
      persistState(
        (prev) => {
          const newAct: Activity = {
            ...activityInput,
            id: `act-${Date.now()}`,
            timestamp: new Date().toISOString(),
          };
          const tasks = [...prev.tasks];
          if (followUpTask && followUpTask.title.trim()) {
            tasks.unshift({
              id: `tsk-${Date.now()}`,
              title: followUpTask.title,
              dueDate: followUpTask.dueDate || REFERENCE_TODAY,
              completed: false,
              ownerId: activityInput.ownerId,
              relatedType: activityInput.opportunityId ? 'Opportunity' : activityInput.accountId ? 'Account' : 'Contact',
              relatedId: activityInput.opportunityId || activityInput.accountId || activityInput.contactId || '',
              relatedLabel: activityInput.subject,
              createdAt: new Date().toISOString(),
            });
          }
          const accounts = prev.accounts.map((acc) => {
            if (acc.id !== activityInput.accountId) return acc;
            const updated = { ...acc, lastActivityDate: newAct.timestamp };
            const openTickets = prev.tickets.filter((t) => t.accountId === acc.id && t.status !== TicketStatus.RESOLVED).length;
            const { score, factors } = calculateAccountHealth(updated, openTickets);
            return { ...updated, healthScore: score, healthFactors: factors };
          });
          const contacts = prev.contacts.map((c) =>
            c.id === activityInput.contactId ? { ...c, lastActivityDate: newAct.timestamp } : c
          );
          return {
            ...prev,
            activities: [newAct, ...prev.activities],
            tasks,
            accounts,
            contacts,
          };
        },
        `Logged ${activityInput.type}: ${activityInput.subject}`
      );
      pushToast('Activity logged', `${activityInput.type} recorded in chronological timeline.`, 'success');
    },
    [persistState, pushToast]
  );

  const toggleTaskComplete: CRMContextValue['toggleTaskComplete'] = useCallback(
    (taskId) => {
      const target = stateRef.current.tasks.find((t) => t.id === taskId);
      persistState(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
        }),
        `${target?.completed ? 'Reopened' : 'Completed'} task: ${target?.title || taskId}`
      );
    },
    [persistState]
  );

  const saveQuote: CRMContextValue['saveQuote'] = useCallback(
    (payload) => {
      const pricing = getSectorConfig(stateRef.current.sector).pricing;
      const calc = calculateQuoteTotals(payload.lineItems, {
        vatRate: pricing.taxRate,
        discountCapPercent: pricing.discountCapPercent,
      });
      const nextStatus = calc.requiresApproval ? QuoteStatus.PENDING_APPROVAL : QuoteStatus.APPROVED;
      let savedQuote!: Quote;

      persistState(
        (prev) => {
          const existing = payload.existingQuoteId ? prev.quotes.find((q) => q.id === payload.existingQuoteId) : undefined;
          let notifications = prev.notifications;
          const account = prev.accounts.find((a) => a.id === payload.accountId);

          if (existing && payload.isNewVersion) {
            const snapshot = {
              version: existing.version,
              createdAt: existing.createdAt,
              grandTotal: existing.grandTotal,
              maxDiscountPercent: existing.maxDiscountPercent,
              status: existing.status,
              notes: existing.managerNotes,
            };
            savedQuote = {
              ...existing,
              version: existing.version + 1,
              lineItems: payload.lineItems,
              subtotal: calc.subtotal,
              vatAmount: calc.vatAmount,
              grandTotal: calc.grandTotal,
              maxDiscountPercent: calc.maxDiscountPercent,
              marginPercent: calc.marginPercent,
              status: nextStatus,
              approvedAt: nextStatus === QuoteStatus.APPROVED ? new Date().toISOString() : undefined,
              sentAt: undefined,
              versionHistory: [snapshot, ...existing.versionHistory],
            };
          } else if (existing) {
            savedQuote = {
              ...existing,
              opportunityId: payload.opportunityId,
              accountId: payload.accountId,
              contactId: payload.contactId,
              lineItems: payload.lineItems,
              subtotal: calc.subtotal,
              vatAmount: calc.vatAmount,
              grandTotal: calc.grandTotal,
              maxDiscountPercent: calc.maxDiscountPercent,
              marginPercent: calc.marginPercent,
              status: nextStatus,
              approvedAt: nextStatus === QuoteStatus.APPROVED ? new Date().toISOString() : undefined,
            };
          } else {
            const num = Math.floor(1050 + Math.random() * 800);
            const prefix =
              (prev.sector || 'business') === 'banking'
                ? 'FEE'
                : (prev.sector || 'business') === 'government'
                  ? 'RFP'
                  : 'QT';
            savedQuote = {
              id: `qt-${Date.now()}`,
              quoteNumber: `${prefix}-2026-${num}`,
              version: 1,
              opportunityId: payload.opportunityId,
              accountId: payload.accountId,
              contactId: payload.contactId,
              ownerId: activeUser.id,
              status: nextStatus,
              lineItems: payload.lineItems,
              subtotal: calc.subtotal,
              vatAmount: calc.vatAmount,
              grandTotal: calc.grandTotal,
              maxDiscountPercent: calc.maxDiscountPercent,
              marginPercent: calc.marginPercent,
              approvedAt: nextStatus === QuoteStatus.APPROVED ? new Date().toISOString() : undefined,
              createdAt: new Date().toISOString(),
              versionHistory: [],
            };
          }

          if (calc.requiresApproval) {
            notifications = addNotification(notifications, {
              title: 'Proposal Pending Discount Approval',
              message: `${savedQuote.quoteNumber} (${account?.name || 'Account'}) has ${calc.maxDiscountPercent}% discount (>${pricing.discountCapPercent}% cap). Margin: ${calc.marginPercent}%.`,
              targetRole: RoleId.SALES_MANAGER,
              severity: calc.marginPercent < pricing.marginFloorPercent ? 'danger' : 'warning',
            });
          }

          const quotes = existing
            ? prev.quotes.map((q) => (q.id === existing.id ? savedQuote : q))
            : [savedQuote, ...prev.quotes];

          return { ...prev, quotes, notifications };
        },
        () => `Saved proposal ${savedQuote.quoteNumber} (${nextStatus})`
      );

      if (calc.requiresApproval) {
        pushToast(
          `Approval required (>${pricing.discountCapPercent}% cap)`,
          `Routed to ${sectorConfig.terminology.managerLabel}. Send remains locked until approved.`,
          'warning'
        );
      } else {
        pushToast(
          'Proposal saved & ready',
          `Within ${pricing.discountCapPercent}% sector limit — ready to send.`,
          'success'
        );
      }
      return savedQuote;
    },
    [activeUser.id, persistState, pushToast, sectorConfig.terminology.managerLabel]
  );

  const sendQuote: CRMContextValue['sendQuote'] = useCallback(
    (quoteId) => {
      const current = stateRef.current;
      const targetQuote = current.quotes.find((q) => q.id === quoteId);
      const targetOpp = targetQuote
        ? current.opportunities.find((o) => o.id === targetQuote.opportunityId)
        : undefined;
      if (
        targetQuote &&
        (current.sector || 'business') === 'banking' &&
        (targetOpp ? !isOpportunityAmlCleared(current, targetOpp) : !isAccountAmlCleared(current, targetQuote.accountId))
      ) {
        const acc = current.accounts.find((a) => a.id === targetQuote.accountId);
        pushToast(
          'AML / KYC Hold Active',
          `${acc?.name || 'Client'} requires Verified AML/KYC clearance before sending a Fee & Rate Proposal.`,
          'danger'
        );
        return;
      }
      persistState(
        (prev) => {
          const quote = prev.quotes.find((q) => q.id === quoteId);
          if (!quote || quote.status !== QuoteStatus.APPROVED) return prev;
          const existingInv = prev.invoices.find((i) => i.quoteId === quote.id);
          const invoices: Invoice[] = existingInv
            ? prev.invoices
            : [
                {
                  id: `inv-${Date.now()}`,
                  invoiceNumber: `INV-2026-${Math.floor(820 + Math.random() * 170)}`,
                  quoteId: quote.id,
                  quoteNumber: quote.quoteNumber,
                  accountId: quote.accountId,
                  opportunityId: quote.opportunityId,
                  amount: quote.grandTotal,
                  paidAmount: 0,
                  status: InvoiceStatus.NOT_INVOICED,
                  approvedDate: (quote.approvedAt || REFERENCE_TODAY).slice(0, 10),
                },
                ...prev.invoices,
              ];
          const notifications = addNotification(prev.notifications, {
            title: `Quote Sent & Queued for Invoicing: ${quote.quoteNumber}`,
            message: `$${quote.grandTotal.toLocaleString()} sent to customer and awaiting Finance invoice.`,
            targetRole: RoleId.FINANCE,
            severity: 'info',
          });
          return {
            ...prev,
            quotes: prev.quotes.map((q) =>
              q.id === quoteId ? { ...q, status: QuoteStatus.SENT, sentAt: new Date().toISOString() } : q
            ),
            invoices,
            notifications,
          };
        },
        `Sent quote ${targetQuote?.quoteNumber || quoteId} to customer`
      );
      pushToast('Quote sent to customer', 'Quote delivered and tracked in Finance billing queue.', 'success');
    },
    [persistState, pushToast]
  );

  // ---------------- SALES MANAGER ACTIONS ----------------
  const reassignRecords: CRMContextValue['reassignRecords'] = useCallback(
    (targetRepId, leadIds, oppIds) => {
      const rep = stateRef.current.users.find((u) => u.id === targetRepId);
      persistState(
        (prev) => {
          const targetRep = prev.users.find((u) => u.id === targetRepId);
          const notifications = addNotification(prev.notifications, {
            title: 'Records Reassigned',
            message: `${leadIds.length} lead(s) and ${oppIds.length} deal(s) assigned to ${targetRep?.name || 'Rep'}.`,
            targetRole: RoleId.SALES_REP,
            severity: 'info',
          });
          return {
            ...prev,
            leads: prev.leads.map((l) => (leadIds.includes(l.id) ? { ...l, ownerId: targetRepId } : l)),
            opportunities: prev.opportunities.map((o) => (oppIds.includes(o.id) ? { ...o, ownerId: targetRepId } : o)),
            quotes: prev.quotes.map((q) => (oppIds.includes(q.opportunityId) ? { ...q, ownerId: targetRepId } : q)),
            complianceRecords: (prev.complianceRecords || []).map((c) =>
              (c.leadId && leadIds.includes(c.leadId)) || (c.opportunityId && oppIds.includes(c.opportunityId))
                ? { ...c, assignedToId: targetRepId }
                : c
            ),
            tasks: prev.tasks.map((t) =>
              !t.completed &&
              ((t.relatedType === 'Lead' && leadIds.includes(t.relatedId)) ||
                (t.relatedType === 'Opportunity' && oppIds.includes(t.relatedId)))
                ? { ...t, ownerId: targetRepId }
                : t
            ),
            notifications,
          };
        },
        `Reassigned ${leadIds.length} lead(s) and ${oppIds.length} deal(s) to ${rep?.name || targetRepId}`
      );
      pushToast('Workload reassigned', `Transferred ${leadIds.length + oppIds.length} records and notified reps.`, 'success');
    },
    [persistState, pushToast]
  );

  const updateSalesTarget: CRMContextValue['updateSalesTarget'] = useCallback(
    (repId, quarter, amount) => {
      const rep = stateRef.current.users.find((u) => u.id === repId);
      persistState(
        (prev) => {
          const exists = prev.salesTargets.some((t) => t.repId === repId && t.quarter === quarter);
          const salesTargets = exists
            ? prev.salesTargets.map((t) => (t.repId === repId && t.quarter === quarter ? { ...t, targetAmount: amount } : t))
            : [...prev.salesTargets, { id: `tgt-${Date.now()}`, repId, quarter, targetAmount: amount }];
          return { ...prev, salesTargets };
        },
        `Updated ${quarter} quota for ${rep?.name || repId} to $${amount.toLocaleString()}`
      );
      pushToast('Target updated', `${quarter} quota saved.`, 'success');
    },
    [persistState, pushToast]
  );

  const reviewQuoteDiscount: CRMContextValue['reviewQuoteDiscount'] = useCallback(
    (quoteId, approved, managerNotes) => {
      const targetQuote = stateRef.current.quotes.find((q) => q.id === quoteId);
      persistState(
        (prev) => {
          const quote = prev.quotes.find((q) => q.id === quoteId);
          if (!quote) return prev;
          const nextStatus = approved ? QuoteStatus.APPROVED : QuoteStatus.REJECTED;
          let notifications = addNotification(prev.notifications, {
            title: approved ? `Quote ${quote.quoteNumber} Approved` : `Quote ${quote.quoteNumber} Rejected`,
            message: approved
              ? `Sales Manager approved ${quote.maxDiscountPercent}% discount. "Send Quote" is now unlocked.`
              : `Discount rejected: ${managerNotes || 'Reduce discount below margin floor.'}`,
            targetRole: RoleId.SALES_REP,
            severity: approved ? 'success' : 'danger',
          });

          let invoices = prev.invoices;
          if (approved && !prev.invoices.some((i) => i.quoteId === quote.id)) {
            invoices = [
              {
                id: `inv-${Date.now()}`,
                invoiceNumber: `INV-2026-${Math.floor(820 + Math.random() * 170)}`,
                quoteId: quote.id,
                quoteNumber: quote.quoteNumber,
                accountId: quote.accountId,
                opportunityId: quote.opportunityId,
                amount: quote.grandTotal,
                paidAmount: 0,
                status: InvoiceStatus.NOT_INVOICED,
                approvedDate: REFERENCE_TODAY,
              },
              ...prev.invoices,
            ];
            notifications = addNotification(notifications, {
              title: `Approved Quote Ready to Invoice: ${quote.quoteNumber}`,
              message: `Sales Manager approved ${quote.quoteNumber} ($${quote.grandTotal.toLocaleString()}) — added to Finance queue.`,
              targetRole: RoleId.FINANCE,
              severity: 'info',
            });
          }

          return {
            ...prev,
            quotes: prev.quotes.map((q) =>
              q.id === quoteId
                ? {
                    ...q,
                    status: nextStatus,
                    managerNotes,
                    approvedAt: approved ? new Date().toISOString() : undefined,
                  }
                : q
            ),
            invoices,
            notifications,
          };
        },
        `${approved ? 'Approved' : 'Rejected'} discount on quote ${targetQuote?.quoteNumber || quoteId}`
      );
      pushToast(
        approved ? 'Discount approved' : 'Discount rejected',
        approved ? 'Sales Representative notified and Send Quote unlocked.' : 'Rep notified to revise quote.',
        approved ? 'success' : 'warning'
      );
    },
    [persistState, pushToast]
  );

  // ---------------- MARKETING ACTIONS ----------------
  const saveSegment: CRMContextValue['saveSegment'] = useCallback(
    (segInput) => {
      persistState(
        (prev) => {
          if (segInput.id) {
            return {
              ...prev,
              segments: prev.segments.map((s) => (s.id === segInput.id ? { ...s, ...segInput } : s)),
            };
          }
          const created: Segment = {
            ...segInput,
            id: `seg-${Date.now()}`,
            createdAt: REFERENCE_TODAY,
          };
          return { ...prev, segments: [created, ...prev.segments] };
        },
        `Saved audience segment "${segInput.name}"`
      );
      pushToast('Segment saved', `"${segInput.name}" is now available for campaigns.`, 'success');
    },
    [persistState, pushToast]
  );

  const launchCampaign: CRMContextValue['launchCampaign'] = useCallback(
    (campInput, recipientCount) => {
      persistState(
        (prev) => {
          const isSent = campInput.status === 'Sent';
          const delivered = isSent ? Math.max(1, recipientCount) : 0;
          const opened = isSent ? Math.round(delivered * 0.58) : 0;
          const clicked = isSent ? Math.round(delivered * 0.22) : 0;
          const leadsGenerated = isSent ? Math.max(1, Math.round(clicked * 0.25)) : 0;
          const revenueAttributed = isSent ? leadsGenerated * 4200 : 0;

          const created: Campaign = {
            ...campInput,
            id: `cmp-${Date.now()}`,
            delivered,
            opened,
            clicked,
            leadsGenerated,
            revenueAttributed,
          };
          const notifications = isSent
            ? addNotification(prev.notifications, {
                title: `Campaign Dispatched: ${campInput.name}`,
                message: `Sent to ${recipientCount} contacts via ${campInput.channel}; ${leadsGenerated} new marketing-attributed leads.`,
                targetRole: RoleId.SALES_REP,
                severity: 'info',
              })
            : prev.notifications;
          return { ...prev, campaigns: [created, ...prev.campaigns], notifications };
        },
        `${campInput.status === 'Sent' ? 'Launched' : 'Scheduled'} ${campInput.channel} campaign "${campInput.name}"`
      );
      pushToast(
        campInput.status === 'Sent' ? 'Campaign dispatched' : 'Campaign scheduled',
        `${recipientCount} eligible subscribed contacts targeted.`,
        'success'
      );
    },
    [persistState, pushToast]
  );

  const dispatchScheduledCampaign: CRMContextValue['dispatchScheduledCampaign'] = useCallback(
    (campaignId, recipientCount) => {
      const target = stateRef.current.campaigns.find((c) => c.id === campaignId);
      if (!target) return;
      persistState(
        (prev) => {
          const delivered = Math.max(1, recipientCount);
          const opened = Math.round(delivered * 0.58);
          const clicked = Math.round(delivered * 0.22);
          const leadsGenerated = Math.max(1, Math.round(clicked * 0.25));
          const revenueAttributed = leadsGenerated * 4200;
          return {
            ...prev,
            campaigns: prev.campaigns.map((c) =>
              c.id === campaignId
                ? {
                    ...c,
                    status: 'Sent',
                    delivered,
                    opened,
                    clicked,
                    leadsGenerated,
                    revenueAttributed,
                  }
                : c
            ),
          };
        },
        `Dispatched scheduled campaign "${target.name}"`
      );
      pushToast('Campaign dispatched', `"${target.name}" sent to ${recipientCount} eligible contacts.`, 'success');
    },
    [persistState, pushToast]
  );

  const toggleContactUnsubscribed: CRMContextValue['toggleContactUnsubscribed'] = useCallback(
    (contactId) => {
      const target = stateRef.current.contacts.find((c) => c.id === contactId);
      if (!target) return;
      const nextUnsub = !target.unsubscribed;
      persistState(
        (prev) => ({
          ...prev,
          contacts: prev.contacts.map((c) =>
            c.id === contactId ? { ...c, unsubscribed: nextUnsub } : c
          ),
        }),
        `${nextUnsub ? 'Unsubscribed' : 'Re-subscribed'} ${target.firstName} ${target.lastName}`
      );
      pushToast(
        nextUnsub ? 'Contact opted out' : 'Contact re-subscribed',
        `${target.firstName} ${target.lastName} is now ${nextUnsub ? 'excluded from' : 'eligible for'} campaigns.`,
        nextUnsub ? 'warning' : 'success'
      );
    },
    [persistState, pushToast]
  );

  const createMarketingContact: CRMContextValue['createMarketingContact'] = useCallback(
    (payload) => {
      persistState(
        (prev) => {
          let account = prev.accounts.find(
            (a) => a.name.trim().toLowerCase() === payload.companyName.trim().toLowerCase()
          );
          const accounts = [...prev.accounts];
          if (!account) {
            account = {
              id: `acc-${Date.now()}`,
              name: payload.companyName.trim(),
              industry: 'Commercial Enterprise',
              territory: payload.country === 'Uganda' || payload.country === 'Kenya' ? 'East Africa' : payload.country === 'Germany' ? 'EMEA' : 'North America',
              country: payload.country.trim() || 'United States',
              companySize: payload.companySize,
              plan: 'Growth',
              mrr: 0,
              ltv: 0,
              npsScore: 50,
              ownedProductIds: [],
              contractId: `CTR-2026-${Math.floor(100 + Math.random() * 899)}`,
              contractValue: 0,
              contractEndDate: '2027-11-19',
              ownerId: 'usr-mk-1',
              lastActivityDate: new Date().toISOString(),
              healthScore: 80,
              healthFactors: {
                productUsage: 80,
                openTicketsScore: 90,
                lastActivityScore: 95,
                npsContribution: 75,
                paymentStanding: 85,
              },
            };
            accounts.unshift(account);
          }
          const newContact: Contact = {
            id: `cnt-${Date.now()}`,
            firstName: payload.firstName.trim(),
            lastName: payload.lastName.trim(),
            email: payload.email.trim(),
            phone: payload.phone.trim() || '—',
            jobTitle: payload.jobTitle.trim() || 'Marketing Contact',
            accountId: account.id,
            country: payload.country.trim() || 'United States',
            companySize: payload.companySize,
            unsubscribed: false,
            lastActivityDate: new Date().toISOString(),
            ownerId: 'usr-mk-1',
          };
          return {
            ...prev,
            accounts,
            contacts: [newContact, ...prev.contacts],
          };
        },
        `Added marketing subscriber ${payload.firstName} ${payload.lastName}`
      );
      pushToast('Subscriber added', `${payload.firstName} ${payload.lastName} added to opted-in audience.`, 'success');
    },
    [persistState, pushToast]
  );

  // ---------------- SUPPORT AGENT & MANAGER ACTIONS ----------------
  const replyToTicket: CRMContextValue['replyToTicket'] = useCallback(
    (ticketId, body, isInternal, attachedKbId) => {
      const targetTicket = stateRef.current.tickets.find((t) => t.id === ticketId);
      persistState(
        (prev) => ({
          ...prev,
          tickets: prev.tickets.map((t) => {
            if (t.id !== ticketId) return t;
            const now = new Date().toISOString();
            const newMsg = {
              id: `msg-${Date.now()}`,
              authorId: activeUser.id,
              authorName: activeUser.name,
              isInternal,
              body,
              timestamp: now,
              attachedKbId,
            };
            const attachedKbIds =
              attachedKbId && !t.attachedKbIds.includes(attachedKbId)
                ? [...t.attachedKbIds, attachedKbId]
                : t.attachedKbIds;
            return {
              ...t,
              status: !isInternal && t.status === TicketStatus.OPEN ? TicketStatus.IN_PROGRESS : t.status,
              firstResponseAt: !isInternal && !t.firstResponseAt ? now : t.firstResponseAt,
              attachedKbIds,
              messages: [...t.messages, newMsg],
            };
          }),
        }),
        `${isInternal ? 'Added internal note on' : 'Replied to'} ticket ${targetTicket?.ticketNumber || ticketId}`
      );
      pushToast(
        isInternal ? 'Internal note added' : 'Reply sent',
        isInternal ? 'Saved to ticket internal thread.' : 'Customer reply sent; first-response SLA satisfied.',
        'success'
      );
    },
    [activeUser.id, activeUser.name, persistState, pushToast]
  );

  const resolveTicket: CRMContextValue['resolveTicket'] = useCallback(
    (ticketId) => {
      const targetTicket = stateRef.current.tickets.find((t) => t.id === ticketId);
      persistState(
        (prev) => ({
          ...prev,
          tickets: prev.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status: TicketStatus.RESOLVED,
                  firstResponseAt: t.firstResponseAt || new Date().toISOString(),
                  resolvedAt: new Date().toISOString(),
                }
              : t
          ),
        }),
        `Resolved ticket ${targetTicket?.ticketNumber || ticketId}`
      );
      pushToast('Ticket resolved', 'Automated CSAT survey triggered to customer contact.', 'success');
    },
    [persistState, pushToast]
  );

  const submitTicketCSAT: CRMContextValue['submitTicketCSAT'] = useCallback(
    (ticketId, score) => {
      const targetTicket = stateRef.current.tickets.find((t) => t.id === ticketId);
      persistState(
        (prev) => {
          const notifications = addNotification(prev.notifications, {
            title: `CSAT Submitted (${score}/5): ${targetTicket?.ticketNumber || ticketId}`,
            message: `Customer rated ticket resolution ${score}/5 stars.`,
            targetRole: RoleId.SUPPORT_MANAGER,
            severity: score <= 2 ? 'warning' : 'success',
          });
          return {
            ...prev,
            tickets: prev.tickets.map((t) =>
              t.id === ticketId ? { ...t, csatScore: score, csatSubmitted: true } : t
            ),
            notifications,
          };
        },
        `Recorded ${score}/5 CSAT for ticket ${targetTicket?.ticketNumber || ticketId}`
      );
      pushToast('CSAT recorded', `Customer rated ${score}/5 stars — reflected in Agent CSAT metrics.`, 'info');
    },
    [persistState, pushToast]
  );

  const updateTicketStatusOrPriority: CRMContextValue['updateTicketStatusOrPriority'] = useCallback(
    (ticketId, updates) => {
      const targetTicket = stateRef.current.tickets.find((t) => t.id === ticketId);
      persistState(
        (prev) => {
          let notifications = prev.notifications;
          if (updates.assigneeId) {
            const agent = prev.users.find((u) => u.id === updates.assigneeId);
            notifications = addNotification(notifications, {
              title: `Ticket Assigned: ${targetTicket?.ticketNumber || ticketId}`,
              message: `Assigned to ${agent?.name || 'Support Agent'} (${updates.priority || targetTicket?.priority || 'Priority'}).`,
              targetRole: RoleId.SUPPORT_AGENT,
              severity: 'info',
            });
          }
          return {
            ...prev,
            tickets: prev.tickets.map((t) => (t.id === ticketId ? { ...t, ...updates } : t)),
            notifications,
          };
        },
        `Updated ticket ${targetTicket?.ticketNumber || ticketId}`
      );
      pushToast('Ticket updated', 'Queue state synchronized.', 'info');
    },
    [persistState, pushToast]
  );

  const flagKBOutdated: CRMContextValue['flagKBOutdated'] = useCallback(
    (kbId, reason) => {
      const targetKb = stateRef.current.kbArticles.find((a) => a.id === kbId);
      persistState(
        (prev) => {
          const kb = prev.kbArticles.find((a) => a.id === kbId);
          const notifications = addNotification(prev.notifications, {
            title: `KB Article Flagged: ${kb?.code || kbId}`,
            message: reason || 'Agent flagged article as outdated during ticket handling.',
            targetRole: RoleId.SUPPORT_MANAGER,
            severity: 'warning',
          });
          return {
            ...prev,
            kbArticles: prev.kbArticles.map((a) =>
              a.id === kbId ? { ...a, outdatedFlagged: true, outdatedReason: reason } : a
            ),
            notifications,
          };
        },
        `Flagged KB article ${targetKb?.code || kbId} as outdated`
      );
      pushToast('Article flagged as outdated', 'Support Manager notified for documentation review.', 'warning');
    },
    [persistState, pushToast]
  );

  const saveKBArticle: CRMContextValue['saveKBArticle'] = useCallback(
    (article) => {
      persistState(
        (prev) => {
          if (article.id) {
            return {
              ...prev,
              kbArticles: prev.kbArticles.map((a) =>
                a.id === article.id
                  ? { ...a, ...article, updatedAt: REFERENCE_TODAY, outdatedFlagged: false, outdatedReason: undefined }
                  : a
              ),
            };
          }
          const created: KBArticle = {
            ...article,
            id: `kb-${Date.now()}`,
            updatedAt: REFERENCE_TODAY,
            outdatedFlagged: false,
            helpfulCount: 1,
          };
          return { ...prev, kbArticles: [created, ...prev.kbArticles] };
        },
        `Published KB article ${article.code}: ${article.title}`
      );
      pushToast('KB article published', `${article.code} is live in the reply composer.`, 'success');
    },
    [persistState, pushToast]
  );

  const updateSLAConfig: CRMContextValue['updateSLAConfig'] = useCallback(
    (config, applyToOpenTickets) => {
      persistState(
        (prev) => {
          let tickets = prev.tickets;
          if (applyToOpenTickets) {
            tickets = prev.tickets.map((t) => {
              if (t.status === TicketStatus.RESOLVED) return t;
              const rule = config.targets.find((r) => r.priority === t.priority);
              if (!rule) return t;
              const createdMs = new Date(t.createdAt).getTime();
              return {
                ...t,
                firstResponseDueAt: new Date(createdMs + rule.firstResponseMinutes * 60000).toISOString(),
                resolutionDueAt: new Date(createdMs + rule.resolutionHours * 3600000).toISOString(),
              };
            });
          }
          const notifications = addNotification(prev.notifications, {
            title: 'SLA Rules Updated',
            message: applyToOpenTickets
              ? 'Support Manager updated SLA targets and applied them to all open tickets.'
              : 'Support Manager updated SLA targets for incoming tickets.',
            targetRole: RoleId.SUPPORT_AGENT,
            severity: 'info',
          });
          return { ...prev, slaConfig: config, tickets, notifications };
        },
        'Updated SLA rules configuration'
      );
      pushToast(
        'SLA rules saved',
        applyToOpenTickets ? 'Targets updated and applied to all open tickets.' : 'Targets saved for new tickets only.',
        'success'
      );
    },
    [persistState, pushToast]
  );

  const scheduleAgentCoaching: CRMContextValue['scheduleAgentCoaching'] = useCallback(
    (agentId) => {
      const agent = stateRef.current.users.find((u) => u.id === agentId);
      persistState(
        (prev) => {
          const notifications = addNotification(prev.notifications, {
            title: '1:1 QA Coaching Scheduled',
            message: `Support Manager scheduled a QA review session for ${agent?.name || 'Support Agent'}.`,
            targetRole: RoleId.SUPPORT_AGENT,
            severity: 'info',
          });
          return {
            ...prev,
            users: prev.users.map((u) => (u.id === agentId ? { ...u, coachingScheduled: true } : u)),
            notifications,
          };
        },
        `Scheduled QA coaching for ${agent?.name || agentId}`
      );
      pushToast('Coaching session scheduled', '1:1 QA review added to agent performance plan.', 'info');
    },
    [persistState, pushToast]
  );

  // ---------------- ACCOUNT MANAGER ACTIONS ----------------
  const logAccountOutreach: CRMContextValue['logAccountOutreach'] = useCallback(
    (accountId, notes, followUpDate) => {
      const targetAcc = stateRef.current.accounts.find((a) => a.id === accountId);
      persistState(
        (prev) => {
          const acc = prev.accounts.find((a) => a.id === accountId);
          if (!acc) return prev;
          const now = new Date().toISOString();
          const openTickets = prev.tickets.filter((t) => t.accountId === acc.id && t.status !== TicketStatus.RESOLVED).length;
          const updatedBase = { ...acc, lastActivityDate: now };
          const { score, factors } = calculateAccountHealth(updatedBase, openTickets);
          const primaryContact = prev.contacts.find((c) => c.accountId === accountId);

          const newActivity: Activity = {
            id: `act-${Date.now()}`,
            type: ActivityType.CALL,
            subject: `Executive Outreach — ${acc.name}`,
            outcome: 'Positive',
            durationMinutes: 30,
            notes,
            timestamp: now,
            ownerId: activeUser.id,
            accountId,
            contactId: primaryContact?.id,
          };

          const tasks = [...prev.tasks];
          if (followUpDate) {
            tasks.unshift({
              id: `tsk-${Date.now()}`,
              title: `Account health follow-up: ${acc.name}`,
              dueDate: followUpDate,
              completed: false,
              ownerId: activeUser.id,
              relatedType: 'Account',
              relatedId: accountId,
              relatedLabel: acc.name,
              createdAt: now,
            });
          }

          return {
            ...prev,
            accounts: prev.accounts.map((a) =>
              a.id === accountId ? { ...updatedBase, healthScore: score, healthFactors: factors } : a
            ),
            activities: [newActivity, ...prev.activities],
            tasks,
          };
        },
        `Logged outreach for ${targetAcc?.name || accountId} & recalculated health score`
      );
      pushToast('Outreach logged & health recalculated', 'Account health score updated from latest engagement.', 'success');
    },
    [activeUser.id, persistState, pushToast]
  );

  const createRenewalOpportunity: CRMContextValue['createRenewalOpportunity'] = useCallback(
    (accountId) => {
      const targetAcc = stateRef.current.accounts.find((a) => a.id === accountId);
      persistState(
        (prev) => {
          const acc = prev.accounts.find((a) => a.id === accountId);
          if (!acc) return prev;
          const contact = prev.contacts.find((c) => c.accountId === accountId);
          const created: Opportunity = {
            id: `opp-${Date.now()}`,
            name: `${acc.name} — Annual Renewal (${acc.contractId})`,
            accountId: acc.id,
            contactId: contact?.id,
            ownerId: activeUser.id,
            stage: DealStage.PROPOSAL,
            probability: STAGE_PROBABILITY[DealStage.PROPOSAL],
            amount: acc.contractValue,
            discountPercent: 0,
            closeDate: acc.contractEndDate,
            quarter: 'Q4',
            type: OpportunityType.RENEWAL,
            contractId: acc.contractId,
            territory: acc.territory,
            createdAt: new Date().toISOString(),
          };
          const notifications = addNotification(prev.notifications, {
            title: `Renewal Deal Created: ${acc.name}`,
            message: `$${acc.contractValue.toLocaleString()} renewal (${acc.contractId}) added to pipeline.`,
            targetRole: RoleId.SALES_MANAGER,
            severity: 'info',
          });
          return { ...prev, opportunities: [created, ...prev.opportunities], notifications };
        },
        `Created renewal opportunity for ${targetAcc?.name || accountId}`
      );
      pushToast('Renewal opportunity created', 'Linked to Account, primary Contact, and Contract ID.', 'success');
    },
    [activeUser.id, persistState, pushToast]
  );

  const createUpsellOpportunity: CRMContextValue['createUpsellOpportunity'] = useCallback(
    (accountId, productId) => {
      const targetAcc = stateRef.current.accounts.find((a) => a.id === accountId);
      const targetProd = stateRef.current.products.find((p) => p.id === productId);
      persistState(
        (prev) => {
          const acc = prev.accounts.find((a) => a.id === accountId);
          const prod = prev.products.find((p) => p.id === productId);
          if (!acc || !prod) return prev;
          const contact = prev.contacts.find((c) => c.accountId === accountId);
          const created: Opportunity = {
            id: `opp-${Date.now()}`,
            name: `${acc.name} — Upsell: ${prod.name}`,
            accountId: acc.id,
            contactId: contact?.id,
            ownerId: activeUser.id,
            stage: DealStage.QUALIFICATION,
            probability: STAGE_PROBABILITY[DealStage.QUALIFICATION],
            amount: prod.unitPrice,
            discountPercent: 0,
            closeDate: '2026-12-18',
            quarter: 'Q4',
            type: OpportunityType.UPSELL,
            upsellProductId: prod.id,
            territory: acc.territory,
            createdAt: new Date().toISOString(),
          };
          const notifications = addNotification(prev.notifications, {
            title: `Upsell Opportunity Launched: ${acc.name}`,
            message: `${prod.name} ($${prod.unitPrice.toLocaleString()}) added to pipeline.`,
            targetRole: RoleId.SALES_REP,
            severity: 'info',
          });
          return { ...prev, opportunities: [created, ...prev.opportunities], notifications };
        },
        `Launched upsell (${targetProd?.name || productId}) for ${targetAcc?.name || accountId}`
      );
      pushToast('Upsell opportunity launched', 'Winning this deal will automatically add the module to Owned Products.', 'success');
    },
    [activeUser.id, persistState, pushToast]
  );

  // ---------------- ADMIN ACTIONS ----------------
  const saveUser: CRMContextValue['saveUser'] = useCallback(
    (userInput) => {
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      persistState(
        (prev) => {
          if (userInput.id) {
            return {
              ...prev,
              users: prev.users.map((u) =>
                u.id === userInput.id
                  ? {
                      ...u,
                      name: userInput.name,
                      email: userInput.email,
                      role: userInput.role,
                      territory: userInput.territory,
                      active: userInput.active,
                    }
                  : u
              ),
            };
          }
          const created: CRMUser = {
            id: `usr-${Date.now()}`,
            name: userInput.name,
            email: userInput.email,
            role: userInput.role,
            territory: userInput.territory,
            active: true,
            welcomeLinkSentAt: userInput.sendWelcomeLink ? new Date().toISOString() : undefined,
            welcomeLinkExpiresAt: userInput.sendWelcomeLink ? expiresAt : undefined,
          };
          return { ...prev, users: [created, ...prev.users] };
        },
        `${userInput.id ? 'Updated' : 'Provisioned'} user ${userInput.name} (${userInput.role})`
      );
      pushToast(
        userInput.id ? 'User updated' : 'User provisioned',
        userInput.sendWelcomeLink
          ? `24-hour welcome login link sent to ${userInput.email}.`
          : `${userInput.name} saved.`,
        'success'
      );
    },
    [persistState, pushToast]
  );

  const toggleUserActive: CRMContextValue['toggleUserActive'] = useCallback(
    (userId) => {
      const targetUser = stateRef.current.users.find((u) => u.id === userId);
      persistState(
        (prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
        }),
        `${targetUser?.active ? 'Deactivated' : 'Reactivated'} account for ${targetUser?.name || userId}`
      );
      pushToast('User status changed', 'Account access updated immediately across active sessions.', 'info');
    },
    [persistState, pushToast]
  );

  const saveWorkflow: CRMContextValue['saveWorkflow'] = useCallback(
    (workflow) => {
      persistState(
        (prev) => {
          const exists = prev.workflows.some((w) => w.id === workflow.id);
          return {
            ...prev,
            workflows: exists
              ? prev.workflows.map((w) => (w.id === workflow.id ? workflow : w))
              : [workflow, ...prev.workflows],
          };
        },
        `Saved workflow rule "${workflow.name}"`
      );
      pushToast('Workflow saved', `${workflow.name} (${workflow.active ? 'Active' : 'Draft'}).`, 'success');
    },
    [persistState, pushToast]
  );

  const toggleWorkflowActive: CRMContextValue['toggleWorkflowActive'] = useCallback(
    (workflowId) => {
      const target = stateRef.current.workflows.find((w) => w.id === workflowId);
      persistState(
        (prev) => ({
          ...prev,
          workflows: prev.workflows.map((w) => (w.id === workflowId ? { ...w, active: !w.active } : w)),
        }),
        `${target?.active ? 'Paused' : 'Activated'} workflow "${target?.name || workflowId}"`
      );
    },
    [persistState]
  );

  const importLeadsFromCSV: CRMContextValue['importLeadsFromCSV'] = useCallback(
    (rows) => {
      const now = new Date().toISOString();
      const newLeads: Lead[] = rows.map((r, i) => ({
        ...r,
        id: `lead-imp-${Date.now()}-${i}`,
        createdAt: now,
      }));
      persistState(
        (prev) => {
          const isBanking = (prev.sector || 'business') === 'banking';
          const importedCompliance: ComplianceCheckItem[] = isBanking
            ? newLeads.map((l, i) => ({
                id: `cmp-imp-${Date.now()}-${i}`,
                referenceCode: `KYC-2026-${Math.floor(550 + i)}`,
                entityName: l.company,
                leadId: l.id,
                category: l.estDealValue >= 50000 ? 'Enhanced Due Diligence (EDD) & Sanctions' : 'UBO & PEP Screening',
                riskLevel: l.estDealValue >= 50000 ? 'High' : 'Medium',
                status: 'Pending Review',
                dueDate: '2026-11-28',
                assignedToId: l.ownerId,
                notes: 'Auto-queued from CIF/Prospect CSV import. Verify AML/KYC clearance prior to conversion.',
              }))
            : [];
          const notifications = addNotification(prev.notifications, {
            title: `CSV Import Completed (${newLeads.length} Leads)`,
            message: isBanking
              ? `Imported ${newLeads.length} KYC prospects and queued them for AML/KYC screening.`
              : `System Administrator imported ${newLeads.length} new leads into Sales queue.`,
            targetRole: RoleId.SALES_REP,
            severity: 'info',
          });
          return {
            ...prev,
            leads: [...newLeads, ...prev.leads],
            complianceRecords: [...importedCompliance, ...(prev.complianceRecords || [])],
            notifications,
          };
        },
        `Imported ${newLeads.length} leads from CSV`
      );
      pushToast('CSV import completed', `${newLeads.length} validated leads added to CRM.`, 'success');
    },
    [persistState, pushToast]
  );

  // ---------------- FINANCE ACTIONS ----------------
  const updateInvoiceStatus: CRMContextValue['updateInvoiceStatus'] = useCallback(
    (invoiceId, status, paidAmount) => {
      const targetInv = stateRef.current.invoices.find((i) => i.id === invoiceId);
      persistState(
        (prev) => {
          const target = prev.invoices.find((i) => i.id === invoiceId);
          const invoices = prev.invoices.map((i) => {
            if (i.id !== invoiceId) return i;
            return {
              ...i,
              status,
              paidAmount,
              invoicedDate: status !== InvoiceStatus.NOT_INVOICED ? i.invoicedDate || REFERENCE_TODAY : undefined,
              dueDate: status !== InvoiceStatus.NOT_INVOICED ? i.dueDate || '2026-12-19' : undefined,
            };
          });
          const accounts = prev.accounts.map((acc) => {
            if (!target || acc.id !== target.accountId) return acc;
            const nextStanding =
              status === InvoiceStatus.FULLY_PAID
                ? 98
                : status === InvoiceStatus.PARTIALLY_PAID
                  ? 85
                  : acc.healthFactors.paymentStanding;
            const updated = { ...acc, healthFactors: { ...acc.healthFactors, paymentStanding: nextStanding } };
            const openTickets = prev.tickets.filter((t) => t.accountId === acc.id && t.status !== TicketStatus.RESOLVED).length;
            const { score, factors } = calculateAccountHealth(updated, openTickets);
            return { ...updated, healthScore: score, healthFactors: factors };
          });
          let notifications = prev.notifications;
          if (status === InvoiceStatus.FULLY_PAID && target) {
            notifications = addNotification(notifications, {
              title: `Invoice Paid: ${target.invoiceNumber}`,
              message: `$${paidAmount.toLocaleString()} settled — Account payment standing updated.`,
              targetRole: RoleId.ACCOUNT_MANAGER,
              severity: 'success',
            });
          }
          return { ...prev, invoices, accounts, notifications };
        },
        `Updated invoice ${targetInv?.invoiceNumber || invoiceId} status to ${status}`
      );
      pushToast('Invoice status updated', `Marked as ${status}.`, 'success');
    },
    [persistState, pushToast]
  );

  const alertAccountManagerForInvoice: CRMContextValue['alertAccountManagerForInvoice'] = useCallback(
    (invoiceId) => {
      const targetInv = stateRef.current.invoices.find((i) => i.id === invoiceId);
      persistState(
        (prev) => {
          const inv = prev.invoices.find((i) => i.id === invoiceId);
          const acc = prev.accounts.find((a) => a.id === inv?.accountId);
          if (!inv) return prev;
          const notifications = addNotification(prev.notifications, {
            title: `Overdue Un-invoiced Quote: ${inv.quoteNumber}`,
            message: `Finance flagged ${inv.quoteNumber} (${acc?.name || 'Account'}) — approved ${inv.approvedDate} and pending invoicing.`,
            targetRole: RoleId.ACCOUNT_MANAGER,
            severity: 'warning',
          });
          return {
            ...prev,
            invoices: prev.invoices.map((i) => (i.id === invoiceId ? { ...i, amAlerted: true } : i)),
            notifications,
          };
        },
        `Flagged un-invoiced quote ${targetInv?.quoteNumber || invoiceId} to Account Manager`
      );
      pushToast('Account Manager alerted', 'Notification sent to Account Management for billing clearance.', 'warning');
    },
    [persistState, pushToast]
  );

  const value: CRMContextValue = {
    state,
    loading,
    theme,
    toggleTheme,
    loggedInUser,
    authError,
    clearAuthError,
    loginWithEmail,
    logout,
    activeRole,
    activeJourneyId,
    activeUser,
    activeSector,
    sectorConfig,
    sectorRoles,
    setActiveJourneyId,
    switchSector,
    updateComplianceRecord,
    verifyPipelineOpportunity,
    onlinePresence,
    syncConnected,
    lastSyncInfo,
    toasts,
    pushToast,
    dismissToast,
    resetDemoData,
    markNotificationRead,
    markAllNotificationsRead,
    createLead,
    linkLeadToExisting,
    updateLeadStatus,
    convertLead,
    moveOpportunityStage,
    createOpportunity,
    assignOpportunityContractId,
    logActivity,
    toggleTaskComplete,
    saveQuote,
    sendQuote,
    reassignRecords,
    updateSalesTarget,
    reviewQuoteDiscount,
    saveSegment,
    launchCampaign,
    dispatchScheduledCampaign,
    toggleContactUnsubscribed,
    createMarketingContact,
    replyToTicket,
    resolveTicket,
    submitTicketCSAT,
    updateTicketStatusOrPriority,
    flagKBOutdated,
    saveKBArticle,
    updateSLAConfig,
    scheduleAgentCoaching,
    logAccountOutreach,
    createRenewalOpportunity,
    createUpsellOpportunity,
    saveUser,
    toggleUserActive,
    saveWorkflow,
    toggleWorkflowActive,
    importLeadsFromCSV,
    updateInvoiceStatus,
    alertAccountManagerForInvoice,
  };

  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
};

export function useCRM(): CRMContextValue {
  const ctx = useContext(CRMContext);
  if (!ctx) throw new Error('useCRM must be used within CRMProvider');
  return ctx;
}
