import { AlertOctagon, Database, FolderOpen, RotateCcw } from 'lucide-react';

interface ErrorStateProps {
  message: string;
  onRestoreSample: () => void;
  onOpenDrawer: () => void;
}

export function ErrorStatePanel({
  message,
  onRestoreSample,
  onOpenDrawer,
}: ErrorStateProps) {
  return (
    <section
      aria-live="polite"
      className="mx-auto my-12 max-w-2xl rounded-2xl border border-alert/35 border-l-4 border-l-alert bg-paper p-6 shadow-[0_24px_48px_-24px_rgba(23,10,43,0.3)] sm:p-8"
    >
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-alert/15 text-alert">
          <AlertOctagon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-alert">
            Could not read filings input
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            No company story generated
          </h1>
          <p className="mt-3 rounded-xl border border-alert/30 bg-alert/8 px-4 py-3 font-mono text-xs leading-relaxed text-alert break-words">
            {message}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Rather than guessing or showing partial numbers, processing stopped
            cleanly. Provide a valid JSON object containing a{' '}
            <code className="rounded bg-paper-mid px-1.5 py-0.5 font-mono text-xs text-ink">
              &quot;filings&quot;
            </code>{' '}
            array, or restore the sample dataset.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onRestoreSample}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-orchid px-5 text-xs font-bold uppercase tracking-[0.06em] text-white transition-all hover:bg-deep"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Restore sample
            </button>
            <button
              type="button"
              onClick={onOpenDrawer}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-[1.5px] border-ink bg-transparent px-5 text-xs font-bold uppercase tracking-[0.06em] text-ink transition-all hover:bg-ink hover:text-canvas"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              Edit JSON
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

interface EmptyFilingsStateProps {
  companyName: string;
  sourceNote: string | null;
  onRestoreSample: () => void;
  onOpenDrawer: () => void;
}

export function EmptyFilingsPanel({
  companyName,
  sourceNote,
  onRestoreSample,
  onOpenDrawer,
}: EmptyFilingsStateProps) {
  return (
    <section
      aria-live="polite"
      className="mx-auto my-12 max-w-2xl rounded-2xl border border-line bg-paper p-6 shadow-[0_24px_48px_-24px_rgba(23,10,43,0.25)] sm:p-8"
    >
      <div className="flex flex-col items-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint text-plum">
          <FolderOpen className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-orchid">
          Valid payload · 0 filings
        </p>
        <h1 className="mt-2 font-display text-2xl font-medium leading-snug tracking-tight text-ink break-words sm:text-3xl">
          {companyName}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          No MCA filings have been recorded in this file yet. Once Accounts,
          Annual returns, or corporate event records are added, the year-by-year
          story, charts, and quality checks will appear here automatically.
        </p>
        {sourceNote && (
          <p className="mt-2 text-xs italic text-ink-subtle">
            Note: {sourceNote}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRestoreSample}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-orchid px-5 text-xs font-bold uppercase tracking-[0.06em] text-white transition-all hover:bg-deep"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Load sample
          </button>
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border-[1.5px] border-ink bg-transparent px-5 text-xs font-bold uppercase tracking-[0.06em] text-ink transition-all hover:bg-ink hover:text-canvas"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            Try another JSON
          </button>
        </div>
      </div>
    </section>
  );
}
