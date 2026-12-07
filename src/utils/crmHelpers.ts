import {
  Account,
  AccountHealthFactors,
  ComplianceCheckItem,
  Contact,
  CRMState,
  Lead,
  Opportunity,
  QuoteLineItem,
  Segment,
  Ticket,
  TicketStatus,
  WorkflowRule,
} from '../types/crm';

export const REFERENCE_TODAY = '2026-11-19';
export const USD_TO_UGX = 3700;

export function formatCurrency(amount: number, currency: 'USD' | 'UGX' = 'USD'): string {
  if (currency === 'UGX') {
    const ugx = Math.round(amount * USD_TO_UGX);
    return `UGX ${ugx.toLocaleString('en-US')}`;
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatShortDate(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysFromRef(dateStr: string, refStr: string = REFERENCE_TODAY): number {
  const target = new Date(dateStr).getTime();
  const ref = new Date(refStr).getTime();
  return Math.round((target - ref) / (1000 * 60 * 60 * 24));
}

export function calculateQuoteTotals(
  lineItems: QuoteLineItem[],
  options?: { vatRate?: number; discountCapPercent?: number }
) {
  const vatRate = options?.vatRate ?? 0.18;
  const discountCapPercent = options?.discountCapPercent ?? 15;
  let subtotal = 0;
  let totalCost = 0;
  let maxDiscountPercent = 0;

  for (const item of lineItems) {
    const gross = item.qty * item.unitPrice;
    const net = gross * (1 - item.discountPercent / 100);
    subtotal += net;
    totalCost += item.qty * item.unitCost;
    if (item.discountPercent > maxDiscountPercent) {
      maxDiscountPercent = item.discountPercent;
    }
  }

  const vatAmount = Number((subtotal * vatRate).toFixed(2));
  const grandTotal = Number((subtotal + vatAmount).toFixed(2));
  const marginPercent = subtotal > 0 ? Number((((subtotal - totalCost) / subtotal) * 100).toFixed(1)) : 0;
  const requiresApproval = maxDiscountPercent > discountCapPercent;

  return {
    subtotal: Number(subtotal.toFixed(2)),
    vatAmount,
    grandTotal,
    maxDiscountPercent,
    marginPercent,
    requiresApproval,
  };
}

export function calculateAccountHealth(
  account: Account,
  openTicketCount: number
): { score: number; factors: AccountHealthFactors } {
  const daysSinceActivity = Math.max(0, -daysFromRef(account.lastActivityDate));
  const lastActivityScore = Math.max(15, Math.min(100, Math.round(100 - daysSinceActivity * 1.4)));
  const openTicketsScore = Math.max(15, Math.min(100, 95 - openTicketCount * 22));
  const npsContribution = Math.max(10, Math.min(100, Math.round(((account.npsScore + 100) / 200) * 100)));

  const factors: AccountHealthFactors = {
    productUsage: account.healthFactors.productUsage,
    openTicketsScore,
    lastActivityScore,
    npsContribution,
    paymentStanding: account.healthFactors.paymentStanding,
  };

  const score = Math.round(
    factors.productUsage * 0.3 +
      factors.openTicketsScore * 0.2 +
      factors.lastActivityScore * 0.2 +
      factors.npsContribution * 0.15 +
      factors.paymentStanding * 0.15
  );

  return { score: Math.max(0, Math.min(100, score)), factors };
}

export function getHealthTier(score: number): { label: 'Healthy' | 'At Risk' | 'Critical'; tone: 'success' | 'warning' | 'danger' } {
  if (score >= 70) return { label: 'Healthy', tone: 'success' };
  if (score >= 40) return { label: 'At Risk', tone: 'warning' };
  return { label: 'Critical', tone: 'danger' };
}

export function evaluateSegmentContacts(segment: Segment, contacts: Contact[]): Contact[] {
  if (!segment.conditions.length) return contacts;
  const refTime = new Date(`${REFERENCE_TODAY}T12:00:00Z`).getTime();

  return contacts.filter((contact) => {
    return segment.conditions.every((cond) => {
      const val = cond.value.trim().toLowerCase();
      if (!val) return true;

      if (cond.field === 'country') {
        const cVal = contact.country.toLowerCase();
        return cond.operator === 'equals' ? cVal === val : cVal.includes(val);
      }
      if (cond.field === 'jobTitle') {
        const cVal = contact.jobTitle.toLowerCase();
        return cond.operator === 'equals' ? cVal === val : cVal.includes(val);
      }
      if (cond.field === 'companySize') {
        const cVal = contact.companySize.toLowerCase();
        return cond.operator === 'equals' ? cVal === val : cVal.includes(val);
      }
      if (cond.field === 'lastActivityDays') {
        const daysNum = Number(val);
        if (Number.isNaN(daysNum)) return true;
        const diffDays = Math.max(0, (refTime - new Date(contact.lastActivityDate).getTime()) / (1000 * 60 * 60 * 24));
        if (cond.operator === 'lte') return diffDays <= daysNum;
        if (cond.operator === 'gt') return diffDays > daysNum;
        return Math.round(diffDays) === daysNum;
      }
      return true;
    });
  });
}

export function getTicketSLAStatus(ticket: Ticket, nowIso = '2026-11-19T08:45:00Z') {
  if (ticket.status === TicketStatus.RESOLVED) {
    const resMet = !ticket.resolvedAt || new Date(ticket.resolvedAt) <= new Date(ticket.resolutionDueAt);
    return {
      state: resMet ? ('On Track' as const) : ('Breached' as const),
      tone: resMet ? ('success' as const) : ('danger' as const),
      remainingLabel: resMet ? 'Resolved within SLA' : 'Resolved after breach',
      progressPercent: 100,
      firstResponseMet: Boolean(ticket.firstResponseAt),
    };
  }

  const nowMs = new Date(nowIso).getTime();
  const createdMs = new Date(ticket.createdAt).getTime();
  const activeDueIso = ticket.firstResponseAt ? ticket.resolutionDueAt : ticket.firstResponseDueAt;
  const dueMs = new Date(activeDueIso).getTime();
  const totalWindow = Math.max(1, dueMs - createdMs);
  const elapsed = nowMs - createdMs;
  const remainingMs = dueMs - nowMs;
  const pct = Math.min(100, Math.max(0, Math.round((elapsed / totalWindow) * 100)));

  if (remainingMs <= 0) {
    const overMins = Math.abs(Math.round(remainingMs / 60000));
    const overStr = overMins >= 60 ? `${Math.floor(overMins / 60)}h ${overMins % 60}m overdue` : `${overMins}m overdue`;
    return {
      state: 'Breached' as const,
      tone: 'danger' as const,
      remainingLabel: overStr,
      progressPercent: 100,
      firstResponseMet: Boolean(ticket.firstResponseAt),
    };
  }

  const remMins = Math.round(remainingMs / 60000);
  const remStr = remMins >= 60 ? `${Math.floor(remMins / 60)}h ${remMins % 60}m left` : `${remMins}m left`;

  if (pct >= 75 || remMins <= 60) {
    return {
      state: 'At Risk' as const,
      tone: 'warning' as const,
      remainingLabel: remStr,
      progressPercent: pct,
      firstResponseMet: Boolean(ticket.firstResponseAt),
    };
  }

  return {
    state: 'On Track' as const,
    tone: 'success' as const,
    remainingLabel: remStr,
    progressPercent: pct,
    firstResponseMet: Boolean(ticket.firstResponseAt),
  };
}

export function detectWorkflowCycle(
  candidate: WorkflowRule,
  existing: WorkflowRule[]
): { hasCycle: boolean; reason?: string } {
  // Check self-loop: updates the exact same module it triggers on without a guard
  for (const act of candidate.actions) {
    if (
      (act.type === 'Update Field' || act.type === 'Assign Record (Round-Robin)') &&
      act.targetModule === candidate.module &&
      candidate.trigger === 'Record Updated'
    ) {
      return {
        hasCycle: true,
        reason: `Self-loop detected: "${candidate.name}" triggers on ${candidate.module} Record Updated and executes "${act.type}" back onto ${act.targetModule}.`,
      };
    }
  }

  // Build directed module dependency graph across active rules + candidate
  const activeSet = existing.filter((w) => w.id !== candidate.id && w.active).concat(candidate);
  const adjacency = new Map<string, { to: string; ruleName: string }[]>();

  for (const rule of activeSet) {
    const edges = adjacency.get(rule.module) ?? [];
    for (const act of rule.actions) {
      if (act.targetModule !== 'Tasks' && (act.type === 'Update Field' || act.type === 'Assign Record (Round-Robin)')) {
        edges.push({ to: act.targetModule, ruleName: rule.name });
      }
    }
    adjacency.set(rule.module, edges);
  }

  // DFS from candidate.module to see if any cycle is reachable
  const visited = new Set<string>();
  const stack = new Set<string>();

  function dfs(node: string, path: string[]): string | null {
    visited.add(node);
    stack.add(node);
    const edges = adjacency.get(node) ?? [];
    for (const edge of edges) {
      if (edge.to === node && candidate.trigger !== 'Record Updated') {
        // single-step field assignment on Record Created is safe unless chained back via Record Updated
        continue;
      }
      if (stack.has(edge.to)) {
        return `${path.join(' -> ')} -> ${edge.to} (via "${edge.ruleName}")`;
      }
      if (!visited.has(edge.to)) {
        const res = dfs(edge.to, [...path, `${edge.to}`]);
        if (res) return res;
      }
    }
    stack.delete(node);
    return null;
  }

  const cyclePath = dfs(candidate.module, [candidate.module]);
  if (cyclePath) {
    return {
      hasCycle: true,
      reason: `Circular dependency detected across workflow chain: ${cyclePath}. Disable or alter the target module before activating.`,
    };
  }

  return { hasCycle: false };
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getLeadComplianceRecord(state: CRMState, lead: Lead): ComplianceCheckItem | undefined {
  const records = state.complianceRecords || [];
  return (
    records.find((r) => r.leadId === lead.id) ||
    (lead.convertedAccountId ? records.find((r) => r.accountId === lead.convertedAccountId) : undefined) ||
    records.find((r) => r.entityName.toLowerCase() === lead.company.toLowerCase())
  );
}

export function isLeadAmlCleared(state: CRMState, lead: Lead): boolean {
  if ((state.sector || 'business') !== 'banking') return true;
  const rec = getLeadComplianceRecord(state, lead);
  return rec?.status === 'Verified';
}

export function getAccountComplianceRecord(state: CRMState, accountId: string): ComplianceCheckItem | undefined {
  const records = state.complianceRecords || [];
  const accountLevel = records.filter((r) => r.accountId === accountId && !r.opportunityId);
  const matching = accountLevel.length > 0 ? accountLevel : records.filter((r) => r.accountId === accountId);
  if (matching.length === 0) return undefined;
  return (
    matching.find((r) => r.status === 'Action Required') ||
    matching.find((r) => r.status === 'Pending Review') ||
    matching[0]
  );
}

export function isAccountAmlCleared(state: CRMState, accountId: string): boolean {
  if ((state.sector || 'business') !== 'banking') return true;
  const records = state.complianceRecords || [];
  const accountLevel = records.filter((r) => r.accountId === accountId && !r.opportunityId);
  const matching = accountLevel.length > 0 ? accountLevel : records.filter((r) => r.accountId === accountId);
  return matching.length > 0 && matching.every((r) => r.status === 'Verified');
}

export function getOpportunityComplianceRecord(state: CRMState, opp: Opportunity): ComplianceCheckItem | undefined {
  const records = state.complianceRecords || [];
  const oppMatches = records.filter((r) => r.opportunityId === opp.id);
  if (oppMatches.length > 0) {
    return (
      oppMatches.find((r) => r.status === 'Action Required') ||
      oppMatches.find((r) => r.status === 'Pending Review') ||
      oppMatches[0]
    );
  }
  return getAccountComplianceRecord(state, opp.accountId);
}

export function isOpportunityAmlCleared(state: CRMState, opp: Opportunity): boolean {
  if ((state.sector || 'business') !== 'banking') return true;
  const records = state.complianceRecords || [];
  const oppMatches = records.filter((r) => r.opportunityId === opp.id);
  const accountLevel = records.filter((r) => r.accountId === opp.accountId && !r.opportunityId);
  const relevant =
    oppMatches.length > 0
      ? [...oppMatches, ...accountLevel]
      : records.filter((r) => r.accountId === opp.accountId);
  return relevant.length > 0 && relevant.every((r) => r.status === 'Verified');
}
