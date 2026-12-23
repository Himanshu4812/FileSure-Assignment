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
      className="mx-auto my-12 max-w-2xl rounded-3xl border border-red-200 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
          <AlertOctagon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
            Could not read filings input
          </p>
          <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-brand-950 sm:text-2xl">
            No company story generated
          </h1>
          <p className="mt-2 rounded-lg border border-red-100 bg-red-50/70 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-red-900 break-words">
            {message}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Rather than guessing or showing partial numbers, processing stopped
            cleanly. Provide a valid JSON object containing a{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              &quot;filings&quot;
            </code>{' '}
            array, or restore the sample dataset.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onRestoreSample}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Restore sample company
            </button>
            <button
              type="button"
              onClick={onOpenDrawer}
              className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-white px-4 py-2 text-sm font-medium text-brand-800 transition-colors hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
              <Database className="h-4 w-4" aria-hidden="true" />
              Edit or upload JSON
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
      className="mx-auto my-12 max-w-2xl rounded-3xl border border-brand-100 bg-white p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col items-center text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
          <FolderOpen className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-brand-700">
          Valid payload · 0 filings
        </p>
        <h1 className="mt-1.5 font-display text-xl font-bold tracking-tight text-brand-950 break-words sm:text-2xl">
          {companyName}
        </h1>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-600">
          No MCA filings have been recorded in this file yet. Once Accounts,
          Annual returns, or corporate event records are added, the year-by-year
          story, charts, and quality checks will appear here automatically.
        </p>
        {sourceNote && (
          <p className="mt-2 text-xs italic text-slate-400">
            Note: {sourceNote}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <button
            type="button"
            onClick={onRestoreSample}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-900"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Load sample company
          </button>
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-white px-4 py-2 text-sm font-medium text-brand-800 transition-colors hover:bg-brand-50"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            Try another JSON
          </button>
        </div>
      </div>
    </section>
  );
}
