import React, { useMemo, useState } from 'react';
import { Filter, Plus, Save, Trash2 } from 'lucide-react';
import { useCRM } from '../../context/CRMContext';
import { SegmentCondition } from '../../types/crm';
import { evaluateSegmentContacts, formatShortDate } from '../../utils/crmHelpers';
import { ActionHeader, inputClass, labelClass, MetricTile, PrimaryButton, StatusLabel } from '../ui/Primitives';

export const SegmentationView: React.FC = () => {
  const { state, saveSegment } = useCRM();

  const [segName, setSegName] = useState('High-Intent East Africa & North America');
  const [segDesc, setSegDesc] = useState('Active decision makers engaged within the last 60 days.');
  const [conditions, setConditions] = useState<SegmentCondition[]>([
    { id: 'cond-1', field: 'lastActivityDays', operator: 'lte', value: '60' },
  ]);

  const addCondition = () => {
    setConditions((prev) => [
      ...prev,
      { id: `cond-${Date.now()}`, field: 'country', operator: 'equals', value: 'United States' },
    ]);
  };

  const updateCondition = (id: string, patch: Partial<SegmentCondition>) => {
    setConditions((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeCondition = (id: string) => {
    setConditions((prev) => prev.filter((c) => c.id !== id));
  };

  const matchingContacts = useMemo(() => {
    return evaluateSegmentContacts(
      { id: 'draft', name: segName, description: segDesc, conditions, createdAt: '' },
      state.contacts
    );
  }, [conditions, segDesc, segName, state.contacts]);

  const eligibleSubscribed = matchingContacts.filter((c) => !c.unsubscribed).length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!segName.trim()) return;
    saveSegment({
      name: segName.trim(),
      description: segDesc.trim(),
      conditions,
    });
  };

  return (
    <div className="space-y-5">
      <ActionHeader
        title="Dynamic Contact Segmentation"
        journeyCode="US-MK-002"
        subtitle="Build AND-combined audience rules across Country, Job Title, Company Size, and relative Last Activity."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MetricTile label="Live Matching Contacts" value={matchingContacts.length} tone="info" hint={`Out of ${state.contacts.length} total contacts`} />
        <MetricTile label="Campaign-Eligible (Subscribed)" value={eligibleSubscribed} tone="success" hint="Excludes unsubscribed contacts" />
        <MetricTile label="Saved Audience Segments" value={state.segments.length} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
              <Filter className="w-4 h-4 text-blue-600" />
              Rule Builder (All conditions must match · AND)
            </h2>
            <button
              type="button"
              onClick={addCondition}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add AND Rule
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Segment Name *</label>
              <input required value={segName} onChange={(e) => setSegName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Description</label>
              <input value={segDesc} onChange={(e) => setSegDesc(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="space-y-2.5">
            {conditions.map((cond, idx) => (
              <div
                key={cond.id}
                className="grid grid-cols-12 gap-2 items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-2.5"
              >
                <div className="col-span-1 text-[11px] font-mono text-[var(--text-muted)]">
                  {idx === 0 ? 'IF' : 'AND'}
                </div>
                <div className="col-span-4">
                  <select
                    value={cond.field}
                    onChange={(e) => {
                      const f = e.target.value as SegmentCondition['field'];
                      updateCondition(cond.id, {
                        field: f,
                        operator: f === 'lastActivityDays' ? 'lte' : f === 'jobTitle' ? 'contains' : 'equals',
                        value: f === 'lastActivityDays' ? '30' : '',
                      });
                    }}
                    className={inputClass}
                  >
                    <option value="country">Country</option>
                    <option value="jobTitle">Job Title</option>
                    <option value="companySize">Company Size</option>
                    <option value="lastActivityDays">Last Activity (days ago)</option>
                  </select>
                </div>
                <div className="col-span-3">
                  <select
                    value={cond.operator}
                    onChange={(e) => updateCondition(cond.id, { operator: e.target.value as SegmentCondition['operator'] })}
                    className={inputClass}
                  >
                    {cond.field === 'lastActivityDays' ? (
                      <>
                        <option value="lte">Within ≤ days</option>
                        <option value="gt">Older than &gt; days</option>
                      </>
                    ) : (
                      <>
                        <option value="equals">Equals</option>
                        <option value="contains">Contains</option>
                      </>
                    )}
                  </select>
                </div>
                <div className="col-span-3">
                  <input
                    value={cond.value}
                    onChange={(e) => updateCondition(cond.id, { value: e.target.value })}
                    placeholder={cond.field === 'companySize' ? '1000+' : 'Value'}
                    className={inputClass}
                  />
                </div>
                <div className="col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() => removeCondition(cond.id)}
                    className="p-1 text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
            <PrimaryButton type="submit">
              <Save className="w-4 h-4" />
              Save Dynamic Segment
            </PrimaryButton>
          </div>
        </form>

        {/* Live Preview + Saved Segments */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-sm font-semibold">Live Audience Preview</h3>
              <span className="text-xs font-mono text-blue-600 dark:text-blue-400 font-semibold">
                {matchingContacts.length} match(es)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--bg-subtle)]/50 border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <th className="py-2 px-3">Contact</th>
                    <th className="py-2 px-3">Country · Size</th>
                    <th className="py-2 px-3">Last Activity</th>
                    <th className="py-2 px-3">Opt-in</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {matchingContacts.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[var(--text-primary)]">
                          {c.firstName} {c.lastName}
                        </div>
                        <div className="text-[var(--text-muted)]">{c.jobTitle}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        {c.country} · {c.companySize}
                      </td>
                      <td className="py-2.5 px-3 font-mono">{formatShortDate(c.lastActivityDate)}</td>
                      <td className="py-2.5 px-3">
                        <StatusLabel
                          label={c.unsubscribed ? 'Opted Out' : 'Eligible'}
                          tone={c.unsubscribed ? 'danger' : 'success'}
                        />
                      </td>
                    </tr>
                  ))}
                  {matchingContacts.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-[var(--text-muted)]">
                        No contacts match the active AND conditions.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--text-muted)]">Saved Segments (Click to Load)</h3>
            <div className="divide-y divide-[var(--border-subtle)]">
              {state.segments.map((seg) => {
                const cnt = evaluateSegmentContacts(seg, state.contacts).length;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => {
                      setSegName(seg.name);
                      setSegDesc(seg.description);
                      setConditions(seg.conditions.map((c) => ({ ...c })));
                    }}
                    className="w-full py-2.5 flex items-center justify-between text-left hover:bg-[var(--bg-hover)] px-2 rounded cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">{seg.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">{seg.description}</div>
                    </div>
                    <span className="font-mono text-xs text-[var(--text-secondary)]">{cnt} contacts</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
