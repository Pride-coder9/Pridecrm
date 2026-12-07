export type SectorId = 'business' | 'banking' | 'government';

export enum RoleId {
  SALES_REP = 'sales_rep',
  SALES_MANAGER = 'sales_manager',
  MARKETING = 'marketing',
  SUPPORT_AGENT = 'support_agent',
  SUPPORT_MANAGER = 'support_manager',
  ACCOUNT_MANAGER = 'account_manager',
  SYS_ADMIN = 'sys_admin',
  FINANCE = 'finance',
  EXECUTIVE = 'executive',
}

export enum LeadStatus {
  NEW = 'New',
  CONTACTED = 'Contacted',
  QUALIFIED = 'Qualified',
  CONVERTED = 'Converted',
  DISQUALIFIED = 'Disqualified',
}

export enum DealStage {
  PROSPECTING = 'Prospecting',
  QUALIFICATION = 'Qualification',
  PROPOSAL = 'Proposal',
  NEGOTIATION = 'Negotiation',
  CLOSED_WON = 'Closed Won',
  CLOSED_LOST = 'Closed Lost',
}

export const STAGE_PROBABILITY: Record<DealStage, number> = {
  [DealStage.PROSPECTING]: 20,
  [DealStage.QUALIFICATION]: 40,
  [DealStage.PROPOSAL]: 60,
  [DealStage.NEGOTIATION]: 80,
  [DealStage.CLOSED_WON]: 100,
  [DealStage.CLOSED_LOST]: 0,
};

export enum QuoteStatus {
  DRAFT = 'Draft',
  PENDING_APPROVAL = 'Pending Approval',
  APPROVED = 'Approved',
  REJECTED = 'Rejected',
  SENT = 'Sent',
}

export enum ActivityType {
  CALL = 'Call',
  EMAIL = 'Email',
  MEETING = 'Meeting',
  DEMO = 'Demo',
}

export enum TicketPriority {
  CRITICAL = 'Critical',
  HIGH = 'High',
  MEDIUM = 'Medium',
  LOW = 'Low',
}

export enum TicketStatus {
  OPEN = 'Open',
  IN_PROGRESS = 'In Progress',
  WAITING = 'Waiting on Customer',
  RESOLVED = 'Resolved',
}

export enum InvoiceStatus {
  NOT_INVOICED = 'Not Invoiced',
  PARTIALLY_PAID = 'Partially Paid',
  FULLY_PAID = 'Fully Paid',
}

export enum OpportunityType {
  NEW_BUSINESS = 'New Business',
  RENEWAL = 'Renewal',
  UPSELL = 'Upsell',
}

export interface SectorTerminology {
  leadSingular: string;
  leadPlural: string;
  opportunitySingular: string;
  opportunityPlural: string;
  accountSingular: string;
  accountPlural: string;
  contactSingular: string;
  contactPlural: string;
  quoteSingular: string;
  quotePlural: string;
  ticketSingular: string;
  ticketPlural: string;
  productLabel: string;
  repLabel: string;
  managerLabel: string;
  execLabel: string;
  financeLabel: string;
  contractIdLabel: string;
}

export interface SectorPricingPolicy {
  taxLabel: string;
  taxRate: number;
  discountCapPercent: number;
  marginFloorPercent: number;
}

export interface SectorProfile {
  id: SectorId;
  name: string;
  shortName: string;
  organizationLabel: string;
  tagline: string;
  description: string;
  terminology: SectorTerminology;
  pricing: SectorPricingPolicy;
}

export interface ComplianceCheckItem {
  id: string;
  referenceCode: string;
  entityName: string;
  leadId?: string;
  accountId?: string;
  opportunityId?: string;
  category: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  status: 'Verified' | 'Pending Review' | 'Action Required';
  dueDate: string;
  assignedToId: string;
  notes: string;
}

export interface RoleDefinition {
  id: RoleId;
  label: string;
  shortLabel: string;
  defaultUserId: string;
  journeys: {
    id: string;
    code: string;
    label: string;
    description: string;
  }[];
}

export interface CRMUser {
  id: string;
  name: string;
  email: string;
  role: RoleId;
  territory: 'North America' | 'EMEA' | 'East Africa' | 'APAC' | 'Global';
  active: boolean;
  welcomeLinkExpiresAt?: string;
  welcomeLinkSentAt?: string;
  csatOverride?: number;
  fcrRate?: number;
  avgResolutionHours?: number;
  coachingScheduled?: boolean;
}

export interface ProductItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  unitCost: number;
  description: string;
}

export interface AccountHealthFactors {
  productUsage: number; // 0-100
  openTicketsScore: number; // 0-100
  lastActivityScore: number; // 0-100
  npsContribution: number; // 0-100
  paymentStanding: number; // 0-100
}

export interface Account {
  id: string;
  name: string;
  industry: string;
  territory: 'North America' | 'EMEA' | 'East Africa' | 'APAC';
  country: string;
  companySize: '1-50' | '51-200' | '201-1000' | '1000+';
  plan: 'Enterprise' | 'Growth' | 'Scale';
  mrr: number;
  ltv: number;
  npsScore: number;
  ownedProductIds: string[];
  contractId: string;
  contractValue: number;
  contractEndDate: string; // YYYY-MM-DD
  ownerId: string;
  lastActivityDate: string; // ISO
  healthScore: number; // 0-100
  healthFactors: AccountHealthFactors;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  accountId: string;
  country: string;
  companySize: '1-50' | '51-200' | '201-1000' | '1000+';
  unsubscribed: boolean;
  lastActivityDate: string; // ISO
  ownerId: string;
}

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  email: string;
  phone: string;
  leadSource: 'Inbound Web' | 'Outbound' | 'Partner' | 'Event' | 'Campaign' | 'CSV Import';
  jobTitle: string;
  industry: string;
  estDealValue: number;
  notes: string;
  status: LeadStatus;
  ownerId: string;
  createdAt: string;
  followUpDate?: string;
  convertedAccountId?: string;
  convertedContactId?: string;
  convertedOpportunityId?: string;
  linkedContactId?: string;
}

export interface Opportunity {
  id: string;
  name: string;
  accountId: string;
  contactId?: string;
  ownerId: string;
  stage: DealStage;
  probability: number;
  amount: number;
  discountPercent: number;
  closeDate: string; // YYYY-MM-DD
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  type: OpportunityType;
  contractId?: string;
  upsellProductId?: string;
  territory: 'North America' | 'EMEA' | 'East Africa' | 'APAC';
  createdAt: string;
}

export interface QuoteLineItem {
  id: string;
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  unitCost: number;
  discountPercent: number;
}

export interface QuoteVersionSnapshot {
  version: number;
  createdAt: string;
  grandTotal: number;
  maxDiscountPercent: number;
  status: QuoteStatus;
  notes?: string;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  version: number;
  opportunityId: string;
  accountId: string;
  contactId: string;
  ownerId: string;
  status: QuoteStatus;
  lineItems: QuoteLineItem[];
  subtotal: number;
  vatAmount: number;
  grandTotal: number;
  maxDiscountPercent: number;
  marginPercent: number;
  managerNotes?: string;
  approvedAt?: string;
  sentAt?: string;
  createdAt: string;
  versionHistory: QuoteVersionSnapshot[];
}

export interface Activity {
  id: string;
  type: ActivityType;
  subject: string;
  outcome: 'Positive' | 'Neutral' | 'Needs Follow-Up' | 'No Answer';
  durationMinutes: number;
  notes: string;
  timestamp: string;
  ownerId: string;
  contactId?: string;
  accountId?: string;
  opportunityId?: string;
}

export interface CRMTask {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
  ownerId: string;
  relatedType: 'Lead' | 'Contact' | 'Account' | 'Opportunity' | 'Ticket';
  relatedId: string;
  relatedLabel: string;
  createdAt: string;
}

export interface TicketMessage {
  id: string;
  authorId: string;
  authorName: string;
  isInternal: boolean;
  body: string;
  timestamp: string;
  attachedKbId?: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  accountId: string;
  contactId: string;
  assigneeId: string;
  createdAt: string;
  firstResponseDueAt: string;
  firstResponseAt?: string;
  resolutionDueAt: string;
  resolvedAt?: string;
  csatScore?: number; // 1-5
  csatSubmitted?: boolean;
  attachedKbIds: string[];
  messages: TicketMessage[];
}

export interface KBArticle {
  id: string;
  code: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  updatedAt: string;
  outdatedFlagged: boolean;
  outdatedReason?: string;
  helpfulCount: number;
}

export interface SegmentCondition {
  id: string;
  field: 'country' | 'jobTitle' | 'companySize' | 'lastActivityDays';
  operator: 'equals' | 'contains' | 'lte' | 'gt';
  value: string;
}

export interface Segment {
  id: string;
  name: string;
  description: string;
  conditions: SegmentCondition[];
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  channel: 'Email' | 'SMS' | 'Social';
  status: 'Draft' | 'Scheduled' | 'Sent';
  scheduledFor: string;
  segmentId: string;
  subject: string;
  body: string;
  attributionModel: 'First-touch' | 'Last-touch';
  spend: number;
  delivered: number;
  opened: number;
  clicked: number;
  leadsGenerated: number;
  revenueAttributed: number;
}

export interface WorkflowRule {
  id: string;
  name: string;
  module: 'Leads' | 'Opportunities' | 'Tickets' | 'Quotes';
  trigger: 'Record Created' | 'Record Updated' | 'Field Changed' | 'Time-based';
  triggerField?: string;
  conditionSummary: string;
  actions: {
    id: string;
    type: 'Assign Record (Round-Robin)' | 'Create Task' | 'Send Email' | 'Update Field';
    targetModule: 'Leads' | 'Opportunities' | 'Tickets' | 'Quotes' | 'Tasks';
    targetField?: string;
    detail: string;
  }[];
  active: boolean;
  executionsCount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  quoteId: string;
  quoteNumber: string;
  accountId: string;
  opportunityId?: string;
  amount: number;
  paidAmount: number;
  status: InvoiceStatus;
  approvedDate: string; // YYYY-MM-DD
  invoicedDate?: string;
  dueDate?: string;
  amAlerted?: boolean;
}

export interface SalesTarget {
  id: string;
  repId: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  targetAmount: number;
}

export interface SLAPriorityTarget {
  priority: TicketPriority;
  firstResponseMinutes: number;
  resolutionHours: number;
  escalationThresholdPercent: number;
}

export interface SLAConfig {
  businessDays: ('Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun')[];
  workStartHour: string;
  workEndHour: string;
  holidays: string[]; // YYYY-MM-DD
  targets: SLAPriorityTarget[];
}

export interface CRMNotification {
  id: string;
  title: string;
  message: string;
  targetRole?: RoleId;
  targetUserId?: string;
  severity: 'info' | 'warning' | 'success' | 'danger';
  createdAt: string;
  read: boolean;
}

export interface CRMState {
  sector?: SectorId;
  complianceRecords?: ComplianceCheckItem[];
  users: CRMUser[];
  products: ProductItem[];
  accounts: Account[];
  contacts: Contact[];
  leads: Lead[];
  opportunities: Opportunity[];
  quotes: Quote[];
  activities: Activity[];
  tasks: CRMTask[];
  tickets: Ticket[];
  kbArticles: KBArticle[];
  segments: Segment[];
  campaigns: Campaign[];
  workflows: WorkflowRule[];
  invoices: Invoice[];
  salesTargets: SalesTarget[];
  slaConfig: SLAConfig;
  notifications: CRMNotification[];
}
