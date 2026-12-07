import React from 'react';
import { CRMProvider, useCRM } from './context/CRMContext';
import { AppShell } from './components/layout/AppShell';
import { EmailCampaignsView } from './components/marketing/EmailCampaignsView';
import { SegmentationView } from './components/marketing/SegmentationView';
import { CampaignROIView } from './components/marketing/CampaignROIView';
import { AudienceView } from './components/marketing/AudienceView';
import { RoleId } from './types/crm';

const renderMarketingView = (journeyId: string) => {
  switch (journeyId) {
    case 'mk-campaigns':
      return <EmailCampaignsView />;
    case 'mk-segments':
      return <SegmentationView />;
    case 'mk-roi':
      return <CampaignROIView />;
    case 'mk-audience':
      return <AudienceView />;
    default:
      return <EmailCampaignsView />;
  }
};

const MarketingWorkspace: React.FC = () => {
  const { activeJourneyId, sectorRoles, loading } = useCRM();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] p-6 max-w-6xl mx-auto space-y-4">
        <div className="h-10 w-64 rounded bg-[var(--bg-subtle)] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-lg bg-[var(--bg-subtle)] animate-pulse" />
      </div>
    );
  }

  const marketingRole = sectorRoles.find((r) => r.id === RoleId.MARKETING) || sectorRoles[0];
  const allowedIds = new Set(marketingRole.journeys.map((j) => j.id));
  const safeJourneyId = allowedIds.has(activeJourneyId) ? activeJourneyId : marketingRole.journeys[0].id;

  return <AppShell>{renderMarketingView(safeJourneyId)}</AppShell>;
};

export default function App() {
  return (
    <CRMProvider>
      <MarketingWorkspace />
    </CRMProvider>
  );
}
