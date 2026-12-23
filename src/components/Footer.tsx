import { ShieldCheck } from 'lucide-react';

interface FooterProps {
  sourceNote: string | null;
  totalRaw: number;
  totalUnique: number;
}

export function Footer({ sourceNote, totalRaw, totalUnique }: FooterProps) {
  return (
    <footer className="mt-14 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>Transparent Processing Guarantee</span>
          </div>
          <p className="max-w-xl text-xs leading-relaxed text-slate-500">
            Every number on this page comes straight from the loaded JSON (
            <span className="tabular-nums font-medium text-slate-700">
              {totalRaw}
            </span>{' '}
            raw records,{' '}
            <span className="tabular-nums font-medium text-slate-700">
              {totalUnique}
            </span>{' '}
            unique). Source rows are never deleted, missing years are never
            invented, and anomalies are flagged instead of silently changed.
          </p>
          {sourceNote && (
            <p className="text-xs italic text-slate-400">
              Dataset note: {sourceNote}
            </p>
          )}
        </div>

        <div className="shrink-0 text-xs text-slate-400">
          Built for <span className="font-semibold text-slate-600">FileSure</span>{' '}
          · A Company&apos;s Story
        </div>
      </div>
    </footer>
  );
}
