import { useCallback, useMemo, useState } from 'react';
import { processFilings } from './lib/index.js';
import { Header } from './components/Header.tsx';
import { HeroSummary } from './components/HeroSummary.tsx';
import { FinancialCharts } from './components/FinancialCharts.tsx';
import { OverviewInsightsSection } from './components/OverviewInsightsSection.tsx';
import { FinancialTable } from './components/FinancialTable.tsx';
import {
  DataQualitySection,
  type QualityFilterMode,
} from './components/DataQualitySection.tsx';
import { TimelineSection } from './components/TimelineSection.tsx';
import { PeopleCapitalLoans } from './components/PeopleCapitalLoans.tsx';
import { MethodologySection } from './components/MethodologySection.tsx';
import { InputDrawer } from './components/InputDrawer.tsx';
import { EmptyFilingsPanel, ErrorStatePanel } from './components/StatePanels.tsx';
import { Footer } from './components/Footer.tsx';
import { DEFAULT_FILINGS_JSON, type DisplayUnit } from './utils/storyFormat.ts';

const DEFAULT_LABEL = 'Tarangini Packaging (Sample)';

export default function App() {
  const [rawJson, setRawJson] = useState<string>(DEFAULT_FILINGS_JSON);
  const [activeLabel, setActiveLabel] = useState<string>(DEFAULT_LABEL);
  const [isDefaultSample, setIsDefaultSample] = useState<boolean>(true);
  const [unit, setUnit] = useState<DisplayUnit>('lakhs');
  const [showReferenceScale, setShowReferenceScale] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [highlightedFindingId, setHighlightedFindingId] = useState<string | null>(
    null,
  );
  const [qualityFilter, setQualityFilter] = useState<QualityFilterMode>('all');

  const result = useMemo(() => processFilings(rawJson), [rawJson]);

  const handleApplyJson = useCallback(
    (jsonText: string, label: string, isDefault = false) => {
      setRawJson(jsonText);
      setActiveLabel(label);
      setIsDefaultSample(isDefault);
      setShowReferenceScale(false);
      setHighlightedFindingId(null);
      setQualityFilter('all');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleResetSample = useCallback(() => {
    handleApplyJson(DEFAULT_FILINGS_JSON, DEFAULT_LABEL, true);
  }, [handleApplyJson]);

  const handleJumpToFinding = useCallback((findingId: string) => {
    setQualityFilter('all');
    setHighlightedFindingId(findingId);
    // Wait one tick so the card renders if the filter was previously narrowed
    window.setTimeout(() => {
      const el = document.getElementById(`finding-${findingId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        document.getElementById('quality')?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 30);
    window.setTimeout(() => {
      setHighlightedFindingId((curr) => (curr === findingId ? null : curr));
    }, 2600);
  }, []);

  const hasFilings = result.ok && result.rawFilings.length > 0;

  return (
    <div id="top" className="min-h-screen bg-canvas text-slate-900">
      <Header
        activeLabel={activeLabel}
        isDefaultSample={isDefaultSample}
        hasValidData={hasFilings}
        onOpenDrawer={() => setDrawerOpen(true)}
        onResetSample={handleResetSample}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
        {!result.ok ? (
          <ErrorStatePanel
            message={result.inputError ?? 'Invalid filings payload.'}
            onRestoreSample={handleResetSample}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        ) : result.rawFilings.length === 0 ? (
          <EmptyFilingsPanel
            companyName={result.summary.companyName}
            sourceNote={result.sourceNote}
            onRestoreSample={handleResetSample}
            onOpenDrawer={() => setDrawerOpen(true)}
          />
        ) : (
          <>
            <HeroSummary
              result={result}
              onJumpToFinding={handleJumpToFinding}
            />

            <FinancialCharts
              result={result}
              unit={unit}
              onUnitChange={setUnit}
              showReferenceScale={showReferenceScale}
              onToggleReferenceScale={() =>
                setShowReferenceScale((prev) => !prev)
              }
              onJumpToFinding={handleJumpToFinding}
            />

            <OverviewInsightsSection
              result={result}
              onJumpToFinding={handleJumpToFinding}
            />

            <FinancialTable
              result={result}
              unit={unit}
              onJumpToFinding={handleJumpToFinding}
            />

            <DataQualitySection
              result={result}
              highlightedFindingId={highlightedFindingId}
              filter={qualityFilter}
              onFilterChange={setQualityFilter}
            />

            <TimelineSection result={result} unit={unit} />

            <PeopleCapitalLoans
              result={result}
              unit={unit}
              onJumpToFinding={handleJumpToFinding}
            />

            <MethodologySection result={result} />
          </>
        )}
      </main>

      {hasFilings && (
        <Footer
          sourceNote={result.sourceNote}
          totalRaw={result.summary.totalRawRecords}
          totalUnique={result.summary.totalUniqueRecords}
        />
      )}

      <InputDrawer
        open={drawerOpen}
        currentJson={rawJson}
        onClose={() => setDrawerOpen(false)}
        onApplyJson={handleApplyJson}
      />
    </div>
  );
}
