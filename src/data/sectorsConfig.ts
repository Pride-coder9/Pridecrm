import { RoleDefinition, RoleId, SectorId, SectorProfile } from '../types/crm';
import { ROLES_CONFIG } from './rolesConfig';

export const SECTOR_LIST: SectorId[] = ['business', 'banking', 'government'];

export const SECTORS_CONFIG: Record<SectorId, SectorProfile> = {
  business: {
    id: 'business',
    name: 'Business & Commercial Enterprise',
    shortName: 'Business',
    organizationLabel: 'Commercial B2B SaaS & Corporate Operations',
    tagline: 'B2B Revenue Pipeline, CPQ Quoting & Customer Success',
    description:
      'Configured for commercial enterprises managing inbound/outbound sales funnels, 18% VAT quotes with a 15% rep discount cap, 25% gross margin floor, and SLA-governed customer support.',
    terminology: {
      leadSingular: 'Lead',
      leadPlural: 'Leads',
      opportunitySingular: 'Opportunity',
      opportunityPlural: 'Opportunities',
      accountSingular: 'Account',
      accountPlural: 'Accounts',
      contactSingular: 'Contact',
      contactPlural: 'Contacts',
      quoteSingular: 'Quote',
      quotePlural: 'Quotes',
      ticketSingular: 'Support Ticket',
      ticketPlural: 'Support Tickets',
      productLabel: 'Product / Module',
      repLabel: 'Sales Representative',
      managerLabel: 'Sales Manager',
      execLabel: 'Executives / C-Suite',
      financeLabel: 'Finance / Billing',
      contractIdLabel: 'Contract ID',
    },
    pricing: {
      taxLabel: 'VAT (18%)',
      taxRate: 0.18,
      discountCapPercent: 15,
      marginFloorPercent: 25,
    },
  },
  banking: {
    id: 'banking',
    name: 'Banking & Financial Services',
    shortName: 'Banking',
    organizationLabel: 'Corporate, Commercial & Treasury Banking',
    tagline: 'KYC Onboarding, Credit & Mandate Origination, Fee Proposals & Dispute SLAs',
    description:
      'Tailored for retail, commercial, and institutional banks with AML/KYC screening queues, CIF client portfolios, 15% service/withholding tax on fee mandates, 10% concession limits, and dispute resolution SLAs.',
    terminology: {
      leadSingular: 'KYC Prospect',
      leadPlural: 'KYC Prospects',
      opportunitySingular: 'Credit & Mandate Deal',
      opportunityPlural: 'Credit & Mandate Deals',
      accountSingular: 'Institutional Client',
      accountPlural: 'Institutional Clients',
      contactSingular: 'Signatory & Officer',
      contactPlural: 'Signatories & Officers',
      quoteSingular: 'Fee & Rate Proposal',
      quotePlural: 'Fee & Rate Proposals',
      ticketSingular: 'Client Case & Dispute',
      ticketPlural: 'Client Cases & Disputes',
      productLabel: 'Financial Facility / Product',
      repLabel: 'Relationship Manager',
      managerLabel: 'Regional RM & Credit Head',
      execLabel: 'Executive Risk & Treasury Board',
      financeLabel: 'Treasury & Fee Settlement',
      contractIdLabel: 'CIF / Mandate ID',
    },
    pricing: {
      taxLabel: 'Service Tax (15%)',
      taxRate: 0.15,
      discountCapPercent: 10,
      marginFloorPercent: 30,
    },
  },
  government: {
    id: 'government',
    name: 'Government & Public Sector',
    shortName: 'Government',
    organizationLabel: 'Ministries, Municipal Authorities & Public Agencies',
    tagline: 'Constituent Intake, Grants & Tenders, 0% Tax-Exempt RFPs & Statutory SLAs',
    description:
      'Configured for ministries, municipalities, and public authorities managing constituent/grant inquiries, procurement tenders, statutory FOIA & audit checks, 0% tax-exempt RFP proposals, and fund accounting.',
    terminology: {
      leadSingular: 'Grant / Constituent Inquiry',
      leadPlural: 'Grant & Constituent Inquiries',
      opportunitySingular: 'Tender & Grant Docket',
      opportunityPlural: 'Tenders & Grant Dockets',
      accountSingular: 'Agency & Public Entity',
      accountPlural: 'Agencies & Public Entities',
      contactSingular: 'Public Official & Liaison',
      contactPlural: 'Public Officials & Liaisons',
      quoteSingular: 'RFP Cost Proposal',
      quotePlural: 'RFP Cost Proposals',
      ticketSingular: 'Service Request',
      ticketPlural: 'Service Requests',
      productLabel: 'Civic Program / Solution',
      repLabel: 'Procurement & Grants Officer',
      managerLabel: 'Director of Public Programs',
      execLabel: 'Permanent Secretary & Agency Head',
      financeLabel: 'Comptroller & Fund Accounting',
      contractIdLabel: 'Treasury Award #',
    },
    pricing: {
      taxLabel: 'Tax Exempt (0%)',
      taxRate: 0,
      discountCapPercent: 5,
      marginFloorPercent: 12,
    },
  },
};

export function getSectorConfig(sector?: SectorId): SectorProfile {
  return SECTORS_CONFIG[sector || 'business'] || SECTORS_CONFIG.business;
}

const SECTOR_ROLE_OVERRIDES: Record<
  SectorId,
  Partial<
    Record<
      RoleId,
      {
        label?: string;
        shortLabel?: string;
        journeys: RoleDefinition['journeys'];
      }
    >
  >
> = {
  business: {
    [RoleId.SYS_ADMIN]: {
      journeys: [
        ...ROLES_CONFIG.find((r) => r.id === RoleId.SYS_ADMIN)!.journeys,
        {
          id: 'ad-sector',
          code: 'US-AD-004',
          label: 'Sector & Compliance Mode',
          description: 'Switch CRM workspace between Business, Banking, and Government configurations.',
        },
      ],
    },
  },
  banking: {
    [RoleId.SALES_REP]: {
      label: 'Relationship Manager',
      shortLabel: 'Rel. Manager',
      journeys: [
        {
          id: 'sr-leads',
          code: 'BNK-RM-001',
          label: 'KYC & Client Onboarding',
          description: 'Screen corporate & wealth prospects with duplicate CIF checks and convert qualified mandates.',
        },
        {
          id: 'bnk-compliance',
          code: 'BNK-AML-002',
          label: 'AML / KYC Screening Queue',
          description: 'Verify PEP, sanctions, beneficial ownership, and risk sign-offs prior to mandate activation.',
        },
        {
          id: 'sr-pipeline',
          code: 'BNK-RM-003',
          label: 'Credit & Mandate Pipeline',
          description: 'Advance syndicated credit, treasury, and trade-finance deals across underwriting stages.',
        },
        {
          id: 'sr-contacts',
          code: 'BNK-CIF-DIR',
          label: 'CIF Clients & Signatories',
          description: 'Browse institutional banking clients, authorized signatories, and mandate exposures.',
        },
        {
          id: 'sr-quotes',
          code: 'BNK-RM-005',
          label: 'Fee & Rate Proposals',
          description: 'Structure multi-facility fee proposals (15% service tax) with 10% concession cap.',
        },
        {
          id: 'sr-activities',
          code: 'BNK-RM-004',
          label: 'Client Briefings & Tasks',
          description: 'Log committee briefings, call memos, and credit follow-up tasks.',
        },
      ],
    },
    [RoleId.SALES_MANAGER]: {
      label: 'Regional RM & Credit Head',
      shortLabel: 'RM Head',
      journeys: [
        {
          id: 'sm-forecast',
          code: 'BNK-HD-001',
          label: 'Book & Mandate Forecast',
          description: 'Track weighted fee & credit origination pipeline and covenant close-date risks.',
        },
        {
          id: 'sm-workload',
          code: 'BNK-HD-002',
          label: 'RM Portfolio Reallocation',
          description: 'Rebalance KYC prospects and active mandates across Relationship Managers.',
        },
        {
          id: 'sm-targets',
          code: 'BNK-HD-003',
          label: 'Deposit & Fee Targets',
          description: 'Monitor quarterly origination quotas, pace, and RM coaching alerts.',
        },
        {
          id: 'sm-approvals',
          code: 'BNK-HD-004',
          label: 'Fee Concession Approvals',
          description: 'Review fee proposals exceeding 10% concession cap against the 30% net yield floor.',
        },
      ],
    },
    [RoleId.MARKETING]: {
      label: 'Product & Wealth Marketing',
      shortLabel: 'Wealth Mktg',
      journeys: [
        {
          id: 'mk-campaigns',
          code: 'BNK-MK-001',
          label: 'Product & Wealth Campaigns',
          description: 'Dispatch compliant treasury, FX, and institutional product communications.',
        },
        {
          id: 'mk-segments',
          code: 'BNK-MK-002',
          label: 'Client Tier Segmentation',
          description: 'Build dynamic institutional and commercial client cohorts with opt-out governance.',
        },
        {
          id: 'mk-roi',
          code: 'BNK-MK-003',
          label: 'Acquisition Attribution',
          description: 'Measure mandate origination CPL and fee revenue attribution across channels.',
        },
      ],
    },
    [RoleId.SUPPORT_AGENT]: {
      label: 'Client Service & Dispute Officer',
      shortLabel: 'Dispute Officer',
      journeys: [
        {
          id: 'sa-tickets',
          code: 'BNK-CS-001',
          label: 'Dispute & Fraud Desk',
          description: 'Handle wire exceptions, card disputes, and API custody cases within regulatory SLAs.',
        },
        {
          id: 'sa-360',
          code: 'BNK-CS-002',
          label: '360° Client Portfolio',
          description: 'Inspect institutional liquidity standing, active facilities, and case history.',
        },
        {
          id: 'sa-kb',
          code: 'BNK-CS-003',
          label: 'Compliance Playbooks',
          description: 'Search, attach, and maintain SWIFT, AML, and treasury troubleshooting SOPs.',
        },
      ],
    },
    [RoleId.SUPPORT_MANAGER]: {
      label: 'Service & Regulatory Ops Head',
      shortLabel: 'Ops Head',
      journeys: [
        {
          id: 'csm-queue',
          code: 'BNK-OPS-001',
          label: 'Regulatory SLA Queue',
          description: 'Monitor real-time dispute response SLAs and central bank escalation timers.',
        },
        {
          id: 'csm-rules',
          code: 'BNK-OPS-002',
          label: 'Banking SLA Policy',
          description: 'Configure settlement window hours, clearing holidays, and priority SLA targets.',
        },
        {
          id: 'csm-csat',
          code: 'BNK-OPS-003',
          label: 'Officer QA & CSAT',
          description: 'Track FCR, dispute turnaround, and client satisfaction across service desks.',
        },
      ],
    },
    [RoleId.ACCOUNT_MANAGER]: {
      label: 'Institutional Account Director',
      shortLabel: 'Account Dir.',
      journeys: [
        {
          id: 'am-health',
          code: 'BNK-AM-001',
          label: 'Portfolio Health & Risk',
          description: 'Monitor 0–100 relationship health scores and log executive covenant reviews.',
        },
        {
          id: 'am-renewals',
          code: 'BNK-AM-002',
          label: 'Facility & Mandate Renewals',
          description: 'Track 90-day credit line & custody maturities and launch renewal mandates.',
        },
        {
          id: 'am-upsell',
          code: 'BNK-AM-003',
          label: 'Treasury Cross-Sell',
          description: 'Identify white-space FX, Trade Finance, and Cash Management expansion deals.',
        },
      ],
    },
    [RoleId.SYS_ADMIN]: {
      label: 'Core Banking CRM Admin',
      shortLabel: 'Core Admin',
      journeys: [
        {
          id: 'ad-sector',
          code: 'BNK-AD-004',
          label: 'Sector & Regulatory Mode',
          description: 'Configure banking governance parameters or switch workspace industry sector.',
        },
        {
          id: 'ad-users',
          code: 'BNK-AD-001',
          label: 'Officers & Entitlements',
          description: 'Provision banking roles, issue 24h onboarding links, and revoke deactivated access.',
        },
        {
          id: 'ad-workflows',
          code: 'BNK-AD-002',
          label: 'Compliance Workflows',
          description: 'Automate KYC routing and fee concession escalations with cycle guardrails.',
        },
        {
          id: 'ad-import',
          code: 'BNK-AD-003',
          label: 'CIF / Prospect CSV Import',
          description: 'Validate and ingest institutional prospect batches into Relationship Manager queues.',
        },
      ],
    },
    [RoleId.FINANCE]: {
      label: 'Treasury & Fee Settlement',
      shortLabel: 'Treasury',
      journeys: [
        {
          id: 'fn-revrec',
          code: 'BNK-TR-001',
          label: 'Fee & Mandate Recognition',
          description: 'Audit won mandates in USD/UGX and flag missing CIF / Mandate IDs.',
        },
        {
          id: 'fn-invoices',
          code: 'BNK-TR-002',
          label: 'Fee Settlement Ledger',
          description: 'Track advisory fee billing, overdue un-billed mandates, and settlements.',
        },
      ],
    },
    [RoleId.EXECUTIVE]: {
      label: 'Executive Risk & Treasury Board',
      shortLabel: 'Exec Board',
      journeys: [
        {
          id: 'ex-kpi',
          code: 'BNK-EX-001',
          label: 'Treasury & Portfolio KPIs',
          description: 'Regional origination coverage, portfolio NPS, and liquidity standing drill-downs.',
        },
        {
          id: 'ex-board',
          code: 'BNK-EX-002',
          label: 'ALCO & Risk Board Pack',
          description: 'Compile and export 7-section ALCO & Credit Committee executive briefs.',
        },
        {
          id: 'ex-target',
          code: 'BNK-EX-003',
          label: 'AUM & Fee Revenue Gauge',
          description: 'Monitor annualized origination run-rate against FY26 institutional targets.',
        },
      ],
    },
  },
  government: {
    [RoleId.SALES_REP]: {
      label: 'Procurement & Grants Officer',
      shortLabel: 'Grants Officer',
      journeys: [
        {
          id: 'sr-leads',
          code: 'GOV-PG-001',
          label: 'Constituent & Grant Intake',
          description: 'Capture agency/municipal requests with duplicate checks and qualify eligible programs.',
        },
        {
          id: 'gov-grants',
          code: 'GOV-REG-002',
          label: 'Statutory Bid & FOIA Compliance',
          description: 'Track procurement clearance, conflict disclosures, and FOIA/audit readiness checks.',
        },
        {
          id: 'sr-pipeline',
          code: 'GOV-PG-003',
          label: 'Tender & Grant Pipeline',
          description: 'Advance public-sector tenders and grant allocations across review stages.',
        },
        {
          id: 'sr-contacts',
          code: 'GOV-AGY-DIR',
          label: 'Agencies & Public Liaisons',
          description: 'Directory of ministries, municipal authorities, and designated public officials.',
        },
        {
          id: 'sr-quotes',
          code: 'GOV-PG-005',
          label: 'RFP Cost Proposals (0% Tax)',
          description: 'Prepare tax-exempt public RFP schedules with strict 5% bid variance controls.',
        },
        {
          id: 'sr-activities',
          code: 'GOV-PG-004',
          label: 'Public Hearings & Tasks',
          description: 'Log inter-agency briefings, committee hearings, and statutory deadline tasks.',
        },
      ],
    },
    [RoleId.SALES_MANAGER]: {
      label: 'Director of Public Programs',
      shortLabel: 'Program Dir.',
      journeys: [
        {
          id: 'sm-forecast',
          code: 'GOV-PD-001',
          label: 'Appropriation & Award Forecast',
          description: 'Track weighted grant/tender allocations and fiscal-year closing deadlines.',
        },
        {
          id: 'sm-workload',
          code: 'GOV-PD-002',
          label: 'Officer Docket Reallocation',
          description: 'Rebalance constituent inquiries and active tenders across Procurement Officers.',
        },
        {
          id: 'sm-targets',
          code: 'GOV-PD-003',
          label: 'Disbursement & Award Quotas',
          description: 'Monitor quarterly agency allocation targets and officer docket pace.',
        },
        {
          id: 'sm-approvals',
          code: 'GOV-PD-004',
          label: 'Bid Variance Approvals',
          description: 'Review RFP cost proposals exceeding the 5% variance cap against cost floors.',
        },
      ],
    },
    [RoleId.MARKETING]: {
      label: 'Public Outreach & Communications',
      shortLabel: 'Public Outreach',
      journeys: [
        {
          id: 'mk-campaigns',
          code: 'GOV-CM-001',
          label: 'Public Advisories & Notices',
          description: 'Publish statutory program notices and grant window announcements.',
        },
        {
          id: 'mk-segments',
          code: 'GOV-CM-002',
          label: 'District & Agency Cohorts',
          description: 'Segment ministries, municipalities, and civic stakeholders with opt-out compliance.',
        },
        {
          id: 'mk-roi',
          code: 'GOV-CM-003',
          label: 'Outreach Reach & Impact',
          description: 'Evaluate notice engagement, grant inquiry conversion, and program uptake.',
        },
      ],
    },
    [RoleId.SUPPORT_AGENT]: {
      label: 'Constituent Services Specialist',
      shortLabel: 'Constituent Svc',
      journeys: [
        {
          id: 'sa-tickets',
          code: 'GOV-CS-001',
          label: 'Constituent Case Desk',
          description: 'Resolve agency & citizen service requests within statutory response mandates.',
        },
        {
          id: 'sa-360',
          code: 'GOV-CS-002',
          label: '360° Agency Dossier',
          description: 'View full agency allocation standing, active civic programs, and case history.',
        },
        {
          id: 'sa-kb',
          code: 'GOV-CS-003',
          label: 'Statutory SOP Library',
          description: 'Search, insert, and update FOIA, accessibility, and procurement SOP articles.',
        },
      ],
    },
    [RoleId.SUPPORT_MANAGER]: {
      label: 'Service Operations Commissioner',
      shortLabel: 'Ops Comm.',
      journeys: [
        {
          id: 'csm-queue',
          code: 'GOV-OP-001',
          label: 'Statutory SLA Queue',
          description: 'Monitor statutory citizen response timers and audit-risk escalations.',
        },
        {
          id: 'csm-rules',
          code: 'GOV-OP-002',
          label: 'FOIA & Mandate SLA Rules',
          description: 'Configure civil-service hours, gazetted holidays, and statutory SLA thresholds.',
        },
        {
          id: 'csm-csat',
          code: 'GOV-OP-003',
          label: 'Citizen Satisfaction QA',
          description: 'Audit constituent satisfaction ratings, first-contact resolution, and coaching.',
        },
      ],
    },
    [RoleId.ACCOUNT_MANAGER]: {
      label: 'Inter-Agency Liaison',
      shortLabel: 'Agency Liaison',
      journeys: [
        {
          id: 'am-health',
          code: 'GOV-AL-001',
          label: 'Agency Readiness Score',
          description: 'Assess 0–100 public agency adoption scores and log inter-agency check-ins.',
        },
        {
          id: 'am-renewals',
          code: 'GOV-AL-002',
          label: 'Inter-Agency MOU Renewals',
          description: 'Track 90-day MOU & appropriation expirations and initiate renewal dockets.',
        },
        {
          id: 'am-upsell',
          code: 'GOV-AL-003',
          label: 'Program Expansion',
          description: 'Identify un-deployed civic modules across ministries and launch add-on grants.',
        },
      ],
    },
    [RoleId.SYS_ADMIN]: {
      label: 'GovCloud Systems Administrator',
      shortLabel: 'Gov Admin',
      journeys: [
        {
          id: 'ad-sector',
          code: 'GOV-AD-004',
          label: 'Sector & Statutory Mode',
          description: 'Configure government statutory parameters or switch organization sector.',
        },
        {
          id: 'ad-users',
          code: 'GOV-AD-001',
          label: 'Officials & Clearances',
          description: 'Provision public-sector roles, issue onboarding tokens, and revoke access.',
        },
        {
          id: 'ad-workflows',
          code: 'GOV-AD-002',
          label: 'Statutory Workflows',
          description: 'Author grant routing and FOIA escalation rules with circular-loop protection.',
        },
        {
          id: 'ad-import',
          code: 'GOV-AD-003',
          label: 'Agency Registry Import',
          description: 'Batch-import constituent inquiries and municipal leads via validated CSV.',
        },
      ],
    },
    [RoleId.FINANCE]: {
      label: 'Comptroller & Fund Accounting',
      shortLabel: 'Comptroller',
      journeys: [
        {
          id: 'fn-revrec',
          code: 'GOV-FA-001',
          label: 'Fund & Award Recognition',
          description: 'Audit awarded grants/tenders in USD/UGX and flag missing Treasury Award #s.',
        },
        {
          id: 'fn-invoices',
          code: 'GOV-FA-002',
          label: 'Treasury Disbursement Ledger',
          description: 'Track voucher invoicing, overdue un-billed awards, and fund settlements.',
        },
      ],
    },
    [RoleId.EXECUTIVE]: {
      label: 'Permanent Secretary & Agency Head',
      shortLabel: 'Agency Head',
      journeys: [
        {
          id: 'ex-kpi',
          code: 'GOV-EX-001',
          label: 'Civic Impact & KPIs',
          description: 'Jurisdictional budget utilization, citizen CSAT, and agency readiness drill-downs.',
        },
        {
          id: 'ex-board',
          code: 'GOV-EX-002',
          label: 'Oversight & Audit Pack',
          description: 'Compile and export 7-section Legislative & Inspector General oversight packs.',
        },
        {
          id: 'ex-target',
          code: 'GOV-EX-003',
          label: 'Budget vs Allocation Gauge',
          description: 'Monitor FY26 grant & procurement award pacing against statutory targets.',
        },
      ],
    },
  },
};

export function getRolesForSector(sector: SectorId = 'business'): RoleDefinition[] {
  const overrides = SECTOR_ROLE_OVERRIDES[sector] || {};
  return ROLES_CONFIG.map((role) => {
    const ov = overrides[role.id];
    if (!ov) return role;
    return {
      ...role,
      label: ov.label || role.label,
      shortLabel: ov.shortLabel || role.shortLabel,
      journeys: ov.journeys || role.journeys,
    };
  });
}
