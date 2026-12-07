import React, { useMemo, useState } from 'react';
import { Eye, Mail, Plus, Send } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { Campaign } from '../../types/crm';
import { evaluateSegmentContacts, formatCurrency } from '../../utils/crmHelpers';
import {
  ActionHeader,
  AlertBanner,
  inputClass,
  labelClass,
  MetricTile,
  Modal,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

const ALLOWED_MERGE_FIELDS = ['first_name', 'last_name', 'company', 'job_title'];

export const EmailCampaignsView: React.FC = () => {
  const { state, launchCampaign, dispatchScheduledCampaign } = useCRM();
  const [composerOpen, setComposerOpen] = useState(false);
  const [previewCampaign, setPreviewCampaign] = useState<Campaign | null>(null);

  const [name, setName] = useState('');
  const [channel, setChannel] = useState<'Email' | 'SMS' | 'Social'>('Email');
  const [scheduledFor, setScheduledFor] = useState('2026-11-20T09:00');
  const [segmentId, setSegmentId] = useState(state.segments[0]?.id || '');
  const [attributionModel, setAttributionModel] = useState<'First-touch' | 'Last-touch'>('First-touch');
  const [spend, setSpend] = useState('3200');
  const [subject, setSubject] = useState('Q4 Revenue Brief for {{company}}');
  const [body, setBody] = useState(
    'Hi {{first_name}},\n\nAs {{job_title}} at {{company}}, see how peer teams lift forecast accuracy in 30 days.'
  );
  const [launchMode, setLaunchMode] = useState<'Sent' | 'Scheduled'>('Sent');

  const activeSegment = state.segments.find((s) => s.id === segmentId) || state.segments[0];

  const audienceSummary = useMemo(() => {
    const matched = activeSegment ? evaluateSegmentContacts(activeSegment, state.contacts) : state.contacts;
    const unsubscribed = matched.filter((c) => c.unsubscribed);
    const eligible = matched.filter((c) => !c.unsubscribed);
    return {
      total: matched.length,
      unsubscribedCount: unsubscribed.length,
      willReceive: eligible.length,
      sampleContact: eligible[0] || state.contacts[0],
    };
  }, [activeSegment, state.contacts]);

  const invalidMergeTokens = useMemo(() => {
    const combined = `${subject} ${body}`;
    const matches = Array.from(combined.matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)).map((m) => m[1].trim());
    return matches.filter((token) => !ALLOWED_MERGE_FIELDS.includes(token));
  }, [body, subject]);

  const renderMergedText = (template: string) => {
    const sample = audienceSummary.sampleContact;
    const acc = state.accounts.find((a) => a.id === sample?.accountId);
    return template
      .replace(/\{\{\s*first_name\s*\}\}/g, sample?.firstName || 'Alex')
      .replace(/\{\{\s*last_name\s*\}\}/g, sample?.lastName || 'Morgan')
      .replace(/\{\{\s*company\s*\}\}/g, acc?.name || 'Acme Corp')
      .replace(/\{\{\s*job_title\s*\}\}/g, sample?.jobTitle || 'VP Operations');
  };

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || invalidMergeTokens.length > 0 || audienceSummary.willReceive === 0) return;
    launchCampaign(
      {
        name: name.trim(),
        channel,
        status: launchMode,
        scheduledFor,
        segmentId: activeSegment?.id || '',
        subject,
        body,
        attributionModel,
        spend: Number(spend) || 0,
      },
      audienceSummary.willReceive
    );
    setName('');
    setComposerOpen(false);
  };

  const totalDelivered = state.campaigns.reduce((s, c) => s + c.delivered, 0);
  const totalOpened = state.campaigns.reduce((s, c) => s + c.opened, 0);
  const totalLeads = state.campaigns.reduce((s, c) => s + c.leadsGenerated, 0);
  const openRate = totalDelivered > 0 ? Math.round((totalOpened / totalDelivered) * 100) : 0;

  return (
    <div className="space-y-5">
      <ActionHeader
        title="Multi-Channel Email Campaigns"
        journeyCode="US-MK-001"
        subtitle="Configure Email, SMS, and Social campaigns with automatic unsubscribe exclusion and merge-tag validation."
        actions={
          <PrimaryButton onClick={() => setComposerOpen(true)}>
            <Plus className="w-4 h-4" />
            Create Campaign
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Campaigns" value={state.campaigns.length} hint="Active & completed" />
        <MetricTile label="Total Delivered" value={totalDelivered.toLocaleString()} hint="Opt-outs suppressed" />
        <MetricTile label="Avg. Open Rate" value={`${openRate}%`} tone="info" hint={`${totalOpened} opens`} />
        <MetricTile label="Leads Generated" value={totalLeads} tone="success" hint="Synced to Sales queue" />
      </div>

      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 text-xs font-semibold text-[var(--text-muted)]">
                <th className="py-2.5 px-4">Campaign & Channel</th>
                <th className="py-2.5 px-4">Target Segment</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Delivered</th>
                <th className="py-2.5 px-4 text-right">Opened</th>
                <th className="py-2.5 px-4 text-right">Clicked</th>
                <th className="py-2.5 px-4 text-right">Leads</th>
                <th className="py-2.5 px-4 text-right">Revenue Attributed</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {state.campaigns.map((cmp) => {
                const seg = state.segments.find((s) => s.id === cmp.segmentId);
                const eligibleRecipients = (seg ? evaluateSegmentContacts(seg, state.contacts) : state.contacts).filter(
                  (c) => !c.unsubscribed
                ).length;
                return (
                  <tr key={cmp.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[var(--text-primary)]">{cmp.name}</div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {cmp.channel} · {cmp.attributionModel}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--text-secondary)]">{seg?.name || 'All Contacts'}</td>
                    <td className="py-3 px-4">
                      <StatusLabel
                        label={cmp.status}
                        tone={cmp.status === 'Sent' ? 'success' : cmp.status === 'Scheduled' ? 'info' : 'neutral'}
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{cmp.delivered}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{cmp.opened}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{cmp.clicked}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">{cmp.leadsGenerated}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatCurrency(cmp.revenueAttributed)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewCampaign(cmp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                        {cmp.status !== 'Sent' && (
                          <PrimaryButton
                            onClick={() => dispatchScheduledCampaign(cmp.id, eligibleRecipients)}
                            disabled={eligibleRecipients === 0}
                            className="px-2.5 py-1"
                          >
                            <Send className="w-3 h-3" />
                            Send Now
                          </PrimaryButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(previewCampaign)}
        onClose={() => setPreviewCampaign(null)}
        title={previewCampaign?.name || 'Campaign Details'}
        subtitle={
          previewCampaign
            ? `${previewCampaign.channel} · ${previewCampaign.attributionModel} · ${previewCampaign.status}`
            : undefined
        }
      >
        {previewCampaign && (
          <div className="space-y-4">
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-4 space-y-2">
              <div className="text-xs font-medium text-[var(--text-muted)]">Rendered Subject</div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                {renderMergedText(previewCampaign.subject)}
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">
                {renderMergedText(previewCampaign.body)}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded border border-[var(--border-subtle)] p-3">
                <div className="text-[var(--text-muted)]">Spend</div>
                <div className="font-mono font-semibold mt-1">{formatCurrency(previewCampaign.spend)}</div>
              </div>
              <div className="rounded border border-[var(--border-subtle)] p-3">
                <div className="text-[var(--text-muted)]">Delivered</div>
                <div className="font-mono font-semibold mt-1">{previewCampaign.delivered}</div>
              </div>
              <div className="rounded border border-[var(--border-subtle)] p-3">
                <div className="text-[var(--text-muted)]">Leads</div>
                <div className="font-mono font-semibold mt-1">{previewCampaign.leadsGenerated}</div>
              </div>
              <div className="rounded border border-[var(--border-subtle)] p-3">
                <div className="text-[var(--text-muted)]">Revenue</div>
                <div className="font-mono font-semibold mt-1 text-emerald-700 dark:text-emerald-400">
                  {formatCurrency(previewCampaign.revenueAttributed)}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        maxWidth="max-w-4xl"
        title="Configure & Launch Campaign"
        subtitle="Unsubscribed contacts are automatically excluded. Allowed merge fields: {{first_name}}, {{last_name}}, {{company}}, {{job_title}}."
      >
        <form onSubmit={handleLaunch} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3.5">
            <div>
              <label className={labelClass}>Campaign Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                placeholder="e.g. Year-End Enterprise Expansion"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Channel</label>
                <select value={channel} onChange={(e) => setChannel(e.target.value as 'Email' | 'SMS' | 'Social')} className={inputClass}>
                  <option value="Email">Email</option>
                  <option value="SMS">SMS</option>
                  <option value="Social">Social</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Target Segment</label>
                <select value={segmentId} onChange={(e) => setSegmentId(e.target.value)} className={inputClass}>
                  {state.segments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Schedule</label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Budget Spend (USD)</label>
                <input
                  type="number"
                  min={0}
                  value={spend}
                  onChange={(e) => setSpend(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <span>Recipient Suppression Math:</span>
              <span className="font-mono font-semibold">
                {audienceSummary.total} Total Contacts − {audienceSummary.unsubscribedCount} Unsubscribed ={' '}
                <strong className="text-blue-700 dark:text-blue-400">{audienceSummary.willReceive} Will Receive</strong>
              </span>
            </div>

            <div>
              <label className={labelClass}>Subject Line *</label>
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} />
            </div>

            <div>
              <label className={labelClass}>Message Body *</label>
              <textarea
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className={inputClass}
              />
            </div>

            {invalidMergeTokens.length > 0 && (
              <AlertBanner
                tone="danger"
                title={`Invalid merge field(s): ${invalidMergeTokens.map((t) => `{{${t}}}`).join(', ')}`}
                description={`Supported fields: ${ALLOWED_MERGE_FIELDS.map((f) => `{{${f}}}`).join(', ')}`}
              />
            )}

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" checked={launchMode === 'Sent'} onChange={() => setLaunchMode('Sent')} />
                  <span>Send Immediately</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" checked={launchMode === 'Scheduled'} onChange={() => setLaunchMode('Scheduled')} />
                  <span>Schedule Send</span>
                </label>
                <select
                  value={attributionModel}
                  onChange={(e) => setAttributionModel(e.target.value as 'First-touch' | 'Last-touch')}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs"
                >
                  <option value="First-touch">First-touch</option>
                  <option value="Last-touch">Last-touch</option>
                </select>
              </div>
              <PrimaryButton
                type="submit"
                disabled={invalidMergeTokens.length > 0 || audienceSummary.willReceive === 0}
              >
                <Send className="w-3.5 h-3.5" />
                {launchMode === 'Sent' ? 'Launch Campaign' : 'Schedule Campaign'}
              </PrimaryButton>
            </div>
          </div>

          {/* Live Email Preview */}
          <div className="lg:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                Live Rendered Preview
              </span>
              <span className="font-mono">{channel}</span>
            </div>
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3 flex-1">
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] pb-2 border-b border-[var(--border-subtle)]">
                <Mail className="w-3.5 h-3.5" />
                <span>
                  To: {audienceSummary.sampleContact?.firstName} {audienceSummary.sampleContact?.lastName} (
                  {audienceSummary.sampleContact?.email})
                </span>
              </div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">{renderMergedText(subject)}</div>
              <div className="text-xs text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">
                {renderMergedText(body)}
              </div>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
