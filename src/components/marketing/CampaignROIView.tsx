import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { downloadCSV, formatCurrency } from '../../utils/crmHelpers';
import { ActionHeader, MetricTile, PrimaryButton, StatusLabel } from '../ui/Primitives';

export const CampaignROIView: React.FC = () => {
  const { state, pushToast } = useCRM();
  const [attributionFilter, setAttributionFilter] = useState<'ALL' | 'First-touch' | 'Last-touch'>('ALL');

  const visibleCampaigns = state.campaigns.filter(
    (c) => attributionFilter === 'ALL' || c.attributionModel === attributionFilter
  );

  const totalLeads = visibleCampaigns.reduce((s, c) => s + c.leadsGenerated, 0);
  const totalRevenue = visibleCampaigns.reduce((s, c) => s + c.revenueAttributed, 0);
  const totalSpend = visibleCampaigns.reduce((s, c) => s + c.spend, 0);
  const avgCPL = totalLeads > 0 ? Math.round(totalSpend / totalLeads) : 0;

  const handleExport = () => {
    downloadCSV(
      'meridian-campaign-roi.csv',
      ['Campaign', 'Channel', 'Attribution Model', 'Spend (USD)', 'Delivered', 'Opened', 'Clicked', 'Leads', 'CPL (USD)', 'Revenue Attributed (USD)', 'ROI %'],
      visibleCampaigns.map((c) => {
        const cpl = c.leadsGenerated > 0 ? Math.round(c.spend / c.leadsGenerated) : 0;
        const roi = c.spend > 0 ? Math.round(((c.revenueAttributed - c.spend) / c.spend) * 100) : 0;
        return [
          c.name,
          c.channel,
          c.attributionModel,
          c.spend,
          c.delivered,
          c.opened,
          c.clicked,
          c.leadsGenerated,
          cpl,
          c.revenueAttributed,
          `${roi}%`,
        ];
      })
    );
    pushToast('Campaign ROI exported', 'Downloaded meridian-campaign-roi.csv.', 'success');
  };

  return (
    <div className="space-y-5">
      <ActionHeader
        title="Campaign ROI & Attribution"
        journeyCode="US-MK-003"
        subtitle="Compare multi-touch revenue attribution, cost per lead (CPL), and return on campaign spend."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-md bg-[var(--bg-subtle)]">
              {(['ALL', 'First-touch', 'Last-touch'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAttributionFilter(m)}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                    attributionFilter === m
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {m === 'ALL' ? 'All Models' : m}
                </button>
              ))}
            </div>
            <PrimaryButton variant="secondary" onClick={handleExport}>
              <Download className="w-4 h-4" />
              Export ROI CSV
            </PrimaryButton>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Total Campaigns" value={visibleCampaigns.length} hint="Filtered by attribution" />
        <MetricTile label="Leads Generated" value={totalLeads} tone="info" />
        <MetricTile label="Revenue Attributed" value={formatCurrency(totalRevenue)} tone="success" />
        <MetricTile label="Avg. Cost per Lead" value={formatCurrency(avgCPL)} hint={`Total spend ${formatCurrency(totalSpend)}`} />
      </div>

      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 text-xs font-semibold text-[var(--text-muted)]">
                <th className="py-2.5 px-4">Campaign</th>
                <th className="py-2.5 px-4">Attribution</th>
                <th className="py-2.5 px-4 text-right">Spend</th>
                <th className="py-2.5 px-4 text-right">Leads</th>
                <th className="py-2.5 px-4 text-right">CPL</th>
                <th className="py-2.5 px-4 text-right">Attributed Revenue</th>
                <th className="py-2.5 px-4 text-right">ROI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {visibleCampaigns.map((c) => {
                const cpl = c.leadsGenerated > 0 ? Math.round(c.spend / c.leadsGenerated) : 0;
                const roi = c.spend > 0 ? Math.round(((c.revenueAttributed - c.spend) / c.spend) * 100) : 0;
                return (
                  <tr key={c.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="py-3 px-4">
                      <div className="font-medium text-[var(--text-primary)]">{c.name}</div>
                      <div className="text-xs text-[var(--text-muted)]">{c.channel}</div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusLabel label={c.attributionModel} tone={c.attributionModel === 'First-touch' ? 'info' : 'neutral'} />
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatCurrency(c.spend)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{c.leadsGenerated}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{formatCurrency(cpl)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                      {formatCurrency(c.revenueAttributed)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                      +{roi}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
