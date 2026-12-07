import { RoleDefinition, RoleId } from '../types/crm';

export const ROLES_CONFIG: RoleDefinition[] = [
  {
    id: RoleId.SALES_REP,
    label: 'Sales Representative',
    shortLabel: 'Sales Rep',
    defaultUserId: 'usr-sr-1',
    journeys: [
      { id: 'sr-leads', code: 'US-SR-001/002', label: 'Leads & Conversion', description: 'Capture leads with duplicate detection and convert qualified prospects.' },
      { id: 'sr-pipeline', code: 'US-SR-003', label: 'Opportunities Pipeline', description: 'Manage deals across Kanban stages and monitor close-date risks.' },
      { id: 'sr-contacts', code: 'CRM-DIR', label: 'Contacts & Accounts', description: 'Browse customer accounts, contacts, and deal relationships.' },
      { id: 'sr-quotes', code: 'US-SR-005', label: 'Quotes Builder', description: 'Build multi-line VAT quotes with 15% discount cap enforcement.' },
      { id: 'sr-activities', code: 'US-SR-004', label: 'Tasks & Activities', description: 'Log calls, emails, meetings, and schedule follow-up tasks.' },
    ],
  },
  {
    id: RoleId.SALES_MANAGER,
    label: 'Sales Manager',
    shortLabel: 'Sales Mgr',
    defaultUserId: 'usr-sm-1',
    journeys: [
      { id: 'sm-forecast', code: 'US-SM-001', label: 'Team Pipeline & Forecast', description: 'Track weighted forecast, stage distribution, and at-risk deals.' },
      { id: 'sm-workload', code: 'US-SM-002', label: 'Rep Workload & Reassign', description: 'Balance rep capacity and bulk-reassign leads and deals.' },
      { id: 'sm-targets', code: 'US-SM-003', label: 'Sales Targets', description: 'Monitor quarterly quota attainment, pace, and coaching alerts.' },
      { id: 'sm-approvals', code: 'US-SM-004', label: 'Discount Approvals', description: 'Review quotes over 15% discount against the 25% margin floor.' },
    ],
  },
  {
    id: RoleId.MARKETING,
    label: 'Marketing Team',
    shortLabel: 'Marketing',
    defaultUserId: 'usr-mk-1',
    journeys: [
      { id: 'mk-campaigns', code: 'US-MK-001', label: 'Email Campaigns', description: 'Create multi-channel campaigns with opt-out filtering and merge validation.' },
      { id: 'mk-segments', code: 'US-MK-002', label: 'Contact Segmentation', description: 'Build dynamic AND audience segments with live count previews.' },
      { id: 'mk-roi', code: 'US-MK-003', label: 'Campaign ROI & Attribution', description: 'Evaluate CPL, first/last-touch attribution, and campaign ROI.' },
      { id: 'mk-audience', code: 'US-MK-004', label: 'Audience & Opt-Ins', description: 'Manage business subscribers, opt-out suppression, and new contacts.' },
    ],
  },
  {
    id: RoleId.SUPPORT_AGENT,
    label: 'Support Agent',
    shortLabel: 'Support Agent',
    defaultUserId: 'usr-sa-1',
    journeys: [
      { id: 'sa-tickets', code: 'US-SA-001', label: 'Ticket Workspace', description: 'Resolve tickets, satisfy SLA timers, and trigger CSAT surveys.' },
      { id: 'sa-360', code: 'US-SA-002', label: '360° Customer History', description: 'View unified MRR, health, owned products, and full interaction log.' },
      { id: 'sa-kb', code: 'US-SA-003', label: 'Knowledge Base Composer', description: 'Search, insert, author, and flag outdated support articles.' },
    ],
  },
  {
    id: RoleId.SUPPORT_MANAGER,
    label: 'Support Manager',
    shortLabel: 'Support Mgr',
    defaultUserId: 'usr-csm-1',
    journeys: [
      { id: 'csm-queue', code: 'US-CSM-001', label: 'Live SLA Queue', description: 'Monitor real-time SLA compliance, at-risk queues, and breaches.' },
      { id: 'csm-rules', code: 'US-CSM-002', label: 'SLA Rules Configuration', description: 'Configure working calendars, holiday exclusions, and priority targets.' },
      { id: 'csm-csat', code: 'US-CSM-003', label: 'Agent CSAT & Performance', description: 'Track CSAT, FCR, resolution times, and <70% coaching alerts.' },
    ],
  },
  {
    id: RoleId.ACCOUNT_MANAGER,
    label: 'Account Manager',
    shortLabel: 'Account Mgr',
    defaultUserId: 'usr-am-1',
    journeys: [
      { id: 'am-health', code: 'US-AM-001', label: 'Account Health Scoring', description: 'Inspect 0–100 health drivers and log proactive outreach.' },
      { id: 'am-renewals', code: 'US-AM-002', label: '90-Day Contract Renewals', description: 'Track upcoming expirations and generate linked renewal deals.' },
      { id: 'am-upsell', code: 'US-AM-003', label: 'Upsell Opportunities', description: 'Compare owned modules vs white-space and launch upsell deals.' },
    ],
  },
  {
    id: RoleId.SYS_ADMIN,
    label: 'System Administrator',
    shortLabel: 'Sys Admin',
    defaultUserId: 'usr-ad-1',
    journeys: [
      { id: 'ad-users', code: 'US-AD-001', label: 'Users & Roles', description: 'Provision accounts, issue 24h welcome links, and toggle access.' },
      { id: 'ad-workflows', code: 'US-AD-002', label: 'Workflow Automation', description: 'Author automation triggers and actions with circular-loop protection.' },
      { id: 'ad-import', code: 'US-AD-003', label: 'CSV Data Import', description: 'Upload, map, validate, and import CSV records with error reporting.' },
    ],
  },
  {
    id: RoleId.FINANCE,
    label: 'Finance / Billing',
    shortLabel: 'Finance',
    defaultUserId: 'usr-fn-1',
    journeys: [
      { id: 'fn-revrec', code: 'US-FN-001', label: 'Revenue Recognition', description: 'Audit Closed Won deals in USD/UGX, flag missing Contract IDs, export.' },
      { id: 'fn-invoices', code: 'US-FN-002', label: 'Quote Invoice Status', description: 'Track invoicing, overdue un-invoiced approvals, and payments.' },
    ],
  },
  {
    id: RoleId.EXECUTIVE,
    label: 'Executives / C-Suite',
    shortLabel: 'Executive',
    defaultUserId: 'usr-ex-1',
    journeys: [
      { id: 'ex-kpi', code: 'US-EX-001', label: 'Strategic KPI Dashboard', description: 'Regional executive metrics with interactive drill-down tables.' },
      { id: 'ex-board', code: 'US-EX-002', label: 'Board Report Generator', description: 'Compile and export 7-section PDF/PowerPoint executive packs.' },
      { id: 'ex-target', code: 'US-EX-003', label: 'Revenue vs Target Gauge', description: 'Monitor attainment pace, daily run-rate, and year-end projection.' },
    ],
  },
];
