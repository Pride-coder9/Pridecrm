import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CheckCheck,
  ChevronRight,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  GitBranch,
  Gauge,
  HeartPulse,
  Kanban,
  Landmark,
  Layers,
  LifeBuoy,
  Mail,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PieChart,
  RefreshCw,
  RotateCcw,
  Scale,
  Shield,
  ShieldCheck,
  Sliders,
  Sun,
  Target,
  TrendingUp,
  UserCog,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { formatDateTime } from '../../utils/crmHelpers';

const JOURNEY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'sr-leads': UserPlus,
  'bnk-compliance': ShieldCheck,
  'gov-grants': Scale,
  'sr-pipeline': Kanban,
  'sr-contacts': Building2,
  'sr-quotes': FileText,
  'sr-activities': Clock,
  'sm-forecast': BarChart3,
  'sm-workload': Users,
  'sm-targets': Target,
  'sm-approvals': Shield,
  'mk-campaigns': Mail,
  'mk-segments': Layers,
  'mk-roi': PieChart,
  'mk-audience': Users,
  'sa-tickets': LifeBuoy,
  'sa-360': Briefcase,
  'sa-kb': BookOpen,
  'csm-queue': Clock,
  'csm-rules': Sliders,
  'csm-csat': BarChart3,
  'am-health': HeartPulse,
  'am-renewals': RefreshCw,
  'am-upsell': TrendingUp,
  'ad-sector': Landmark,
  'ad-users': UserCog,
  'ad-workflows': GitBranch,
  'ad-import': FileSpreadsheet,
  'fn-revrec': CreditCard,
  'fn-invoices': FileText,
  'ex-kpi': BarChart3,
  'ex-board': FileText,
  'ex-target': Gauge,
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    theme,
    toggleTheme,
    activeRole,
    activeJourneyId,
    activeUser,
    sectorConfig,
    sectorRoles,
    setActiveJourneyId,
    onlinePresence,
    syncConnected,
    lastSyncInfo,
    toasts,
    dismissToast,
    resetDemoData,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCRM();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [presenceOpen, setPresenceOpen] = useState(false);

  const currentRoleDef = sectorRoles.find((r) => r.id === activeRole) || sectorRoles[0];
  const currentJourney =
    currentRoleDef.journeys.find((j) => j.id === activeJourneyId) || currentRoleDef.journeys[0];

  const roleNotifications = state.notifications.filter(
    (n) => !n.targetRole || n.targetRole === activeRole
  );
  const unreadNotifications = roleNotifications.filter((n) => !n.read);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Persistent Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 flex items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="lg:hidden p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex p-1.5 rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>

          <span className="font-display font-bold text-base tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
            Meridian CRM
          </span>

          <div className="hidden md:flex items-center gap-1.5 text-xs text-[var(--text-muted)] min-w-0">
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="font-semibold text-blue-700 dark:text-blue-400 shrink-0">{sectorConfig.shortName}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-medium text-[var(--text-secondary)]">{currentRoleDef.label}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[var(--text-primary)] font-medium truncate">{currentJourney?.label}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {/* Real-Time Sync & Online Presence */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setPresenceOpen((o) => !o);
                setNotifOpen(false);
              }}
              title="Real-time multi-role sync status"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
            >
              {syncConnected ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              )}
              <span className="hidden sm:inline">
                {syncConnected ? `Live Sync · ${Math.max(1, onlinePresence.length)} online` : 'Reconnecting'}
              </span>
            </button>

            {presenceOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl z-40 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Active Sessions ({onlinePresence.length})
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-muted)]">
                    {syncConnected ? 'SSE Connected' : 'Offline'}
                  </span>
                </div>
                <div className="divide-y divide-[var(--border-subtle)] max-h-60 overflow-y-auto">
                  {onlinePresence.map((p) => {
                    const roleDef = sectorRoles.find((r) => r.id === p.role);
                    return (
                      <div key={p.userId} className="px-4 py-2.5 flex items-center justify-between text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--text-primary)] truncate">
                            {p.name} {p.userId === activeUser.id ? '(You)' : ''}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] truncate">
                            {roleDef?.label || p.role}
                          </div>
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                          Active
                        </span>
                      </div>
                    );
                  })}
                  {onlinePresence.length === 0 && (
                    <div className="px-4 py-4 text-xs text-[var(--text-muted)] text-center">
                      Establishing real-time presence...
                    </div>
                  )}
                </div>
                {lastSyncInfo?.actionSummary && (
                  <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 text-[11px] space-y-0.5">
                    <div className="font-semibold text-[var(--text-secondary)]">Latest Synced Action</div>
                    <div className="text-[var(--text-primary)]">
                      {lastSyncInfo.actorName} ({lastSyncInfo.actorRole}): {lastSyncInfo.actionSummary}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notifications Popover (Role-Scoped) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setPresenceOpen(false);
              }}
              aria-label="Notifications"
              className="relative p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded bg-red-600 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                  {unreadNotifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl z-40 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {currentRoleDef.shortLabel} Alerts ({unreadNotifications.length} unread)
                  </span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-[var(--border-subtle)] max-h-80 overflow-y-auto">
                  {roleNotifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 text-xs space-y-1 hover:bg-[var(--bg-hover)] cursor-pointer ${
                        n.read ? 'opacity-65' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text-primary)]">{n.title}</span>
                        {!n.read && <span className="text-[10px] font-mono text-blue-600 dark:text-blue-400">NEW</span>}
                      </div>
                      <p className="text-[var(--text-secondary)]">{n.message}</p>
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">{formatDateTime(n.createdAt)}</div>
                    </button>
                  ))}
                  {roleNotifications.length === 0 && (
                    <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                      No notifications for {currentRoleDef.shortLabel}.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Reset Demo Data */}
          <button
            type="button"
            onClick={resetDemoData}
            title="Reset sample CRM data"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>

          {/* Active Workspace Indicator */}
          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[var(--border-subtle)] text-xs">
            <div className="w-7 h-7 rounded-md bg-blue-700 text-white font-semibold flex items-center justify-center text-[11px]">
              {activeUser.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)}
            </div>
            <div className="leading-tight">
              <div className="font-semibold text-[var(--text-primary)] whitespace-nowrap">{activeUser.name}</div>
              <div className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">Business Marketing</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex min-w-0">
        {/* Desktop Collapsible Sidebar (Strictly Role-Scoped Tabs Only) */}
        <aside
          className={`hidden lg:flex flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0 transition-all duration-150 no-print ${
            sidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          <div className="p-3 space-y-1 flex-1 overflow-y-auto">
            {!sidebarCollapsed && (
              <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-muted)]">
                {currentRoleDef.label}
              </div>
            )}
            {currentRoleDef.journeys.map((j) => {
              const Icon = JOURNEY_ICONS[j.id] || Briefcase;
              const active = j.id === currentJourney?.id;
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => setActiveJourneyId(j.id)}
                  title={sidebarCollapsed ? `${j.label} (${j.code})` : undefined}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && (
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{j.label}</div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">{j.code}</div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {!sidebarCollapsed && (
            <div className="p-3 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)] space-y-0.5">
              <div>
                Sector: <span className="font-semibold text-[var(--text-primary)]">{sectorConfig.shortName}</span>
              </div>
              <div>
                Role scope: <span className="font-semibold text-[var(--text-secondary)]">{currentRoleDef.shortLabel}</span>
              </div>
            </div>
          )}
        </aside>

        {/* Mobile Drawer (Strictly Role-Scoped Tabs Only) */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/50">
            <div className="w-72 max-w-[85vw] bg-[var(--bg-surface)] h-full p-4 flex flex-col gap-3 overflow-y-auto border-r border-[var(--border-subtle)]">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                <span className="font-display font-bold text-base">Meridian CRM</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded hover:bg-[var(--bg-subtle)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1 flex-1">
                <div className="text-xs font-semibold text-[var(--text-muted)] mb-1">{currentRoleDef.label}</div>
                {currentRoleDef.journeys.map((j) => {
                  const Icon = JOURNEY_ICONS[j.id] || Briefcase;
                  const active = j.id === currentJourney?.id;
                  return (
                    <button
                      key={j.id}
                      type="button"
                      onClick={() => {
                        setActiveJourneyId(j.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium ${
                        active ? 'bg-[var(--accent-soft)] text-blue-700 dark:text-blue-300' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{j.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
                <div className="text-xs">
                  <div className="font-semibold text-[var(--text-primary)]">{activeUser.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">Business · Marketing</div>
                </div>
              </div>
            </div>
            <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
          </div>
        )}

        {/* Primary Workspace Viewport */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-lg p-3.5 flex items-start justify-between gap-3"
            >
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">{t.title}</div>
                {t.detail && <div className="text-xs text-[var(--text-muted)] mt-0.5">{t.detail}</div>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
