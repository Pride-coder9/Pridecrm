import React, { useMemo, useState } from 'react';
import { Plus, Search, UserCheck, UserMinus } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Contact } from '../../types/crm';
import { formatShortDate } from '../../utils/crmHelpers';
import {
  ActionHeader,
  inputClass,
  labelClass,
  MetricTile,
  Modal,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

export const AudienceView: React.FC = () => {
  const { state, toggleContactUnsubscribed, createMarketingContact } = useCRM();
  const [search, setSearch] = useState('');
  const [optFilter, setOptFilter] = useState<'ALL' | 'ELIGIBLE' | 'UNSUBSCRIBED'>('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [country, setCountry] = useState('United States');
  const [companySize, setCompanySize] = useState<Contact['companySize']>('201-1000');

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.contacts.filter((c) => {
      if (optFilter === 'ELIGIBLE' && c.unsubscribed) return false;
      if (optFilter === 'UNSUBSCRIBED' && !c.unsubscribed) return false;
      if (!q) return true;
      const acc = state.accounts.find((a) => a.id === c.accountId);
      return (
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.jobTitle.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        (acc?.name || '').toLowerCase().includes(q)
      );
    });
  }, [optFilter, search, state.accounts, state.contacts]);

  const totalCount = state.contacts.length;
  const eligibleCount = state.contacts.filter((c) => !c.unsubscribed).length;
  const unsubscribedCount = totalCount - eligibleCount;
  const accountCoverage = new Set(state.contacts.map((c) => c.accountId)).size;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !companyName.trim()) return;
    createMarketingContact({
      firstName,
      lastName,
      email,
      phone,
      jobTitle,
      companyName,
      country,
      companySize,
    });
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setJobTitle('');
    setCompanyName('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-5">
      <ActionHeader
        title="Audience & Opt-In Governance"
        journeyCode="US-MK-004"
        subtitle="Manage business contacts, add subscribers, and enforce global unsubscribe suppression across campaigns."
        actions={
          <PrimaryButton onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" />
            Add Subscriber
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Total Business Contacts" value={totalCount} hint="Synced across accounts" />
        <MetricTile label="Campaign-Eligible" value={eligibleCount} tone="success" hint="Subscribed opt-in" />
        <MetricTile
          label="Unsubscribed (Suppressed)"
          value={unsubscribedCount}
          tone={unsubscribedCount > 0 ? 'warning' : 'neutral'}
          hint="Auto-excluded from sends"
        />
        <MetricTile label="Accounts Reached" value={accountCoverage} tone="info" hint="Active business logos" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by contact, company, title, or country..."
            className={`${inputClass} pl-9`}
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-subtle)]">
          {(
            [
              { id: 'ALL', label: `All (${totalCount})` },
              { id: 'ELIGIBLE', label: `Eligible (${eligibleCount})` },
              { id: 'UNSUBSCRIBED', label: `Opted Out (${unsubscribedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOptFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                optFilter === tab.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 text-xs font-semibold text-[var(--text-muted)]">
                <th className="py-2.5 px-4">Contact & Role</th>
                <th className="py-2.5 px-4">Company Account</th>
                <th className="py-2.5 px-4">Region & Size</th>
                <th className="py-2.5 px-4">Email</th>
                <th className="py-2.5 px-4">Last Activity</th>
                <th className="py-2.5 px-4">Opt-In Status</th>
                <th className="py-2.5 px-4 text-right">Preference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {filteredContacts.map((c) => {
                const acc = state.accounts.find((a) => a.id === c.accountId);
                return (
                  <tr key={c.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[var(--text-primary)]">
                        {c.firstName} {c.lastName}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">{c.jobTitle}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                      {acc?.name || 'Commercial Account'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                      {c.country} · {c.companySize}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[var(--text-secondary)]">{c.email}</td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums text-[var(--text-muted)]">
                      {formatShortDate(c.lastActivityDate)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel
                        label={c.unsubscribed ? 'Opted Out' : 'Eligible'}
                        tone={c.unsubscribed ? 'danger' : 'success'}
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleContactUnsubscribed(c.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer whitespace-nowrap"
                      >
                        {c.unsubscribed ? (
                          <>
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            Re-subscribe
                          </>
                        ) : (
                          <>
                            <UserMinus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            Unsubscribe
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredContacts.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-[var(--text-muted)]">
                    No contacts match your current search or opt-in filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Business Subscriber"
        subtitle="New contacts are opted in immediately and available across Segmentation and Email Campaigns."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={labelClass}>First Name *</label>
              <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Last Name *</label>
              <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Business Email *</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} placeholder="+1-555-0192" />
            </div>
            <div>
              <label className={labelClass}>Company Name *</label>
              <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Job Title</label>
              <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={inputClass} placeholder="VP Marketing" />
            </div>
            <div>
              <label className={labelClass}>Country</label>
              <input value={country} onChange={(e) => setCountry(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Company Size</label>
              <select
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value as Contact['companySize'])}
                className={inputClass}
              >
                <option value="1-50">1-50</option>
                <option value="51-200">51-200</option>
                <option value="201-1000">201-1000</option>
                <option value="1000+">1000+</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
            <PrimaryButton type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </PrimaryButton>
            <PrimaryButton type="submit">Add Subscriber</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
