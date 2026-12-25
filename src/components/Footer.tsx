interface FooterProps {
  sourceNote: string | null;
  totalRaw: number;
  totalUnique: number;
}

export function Footer({ sourceNote, totalRaw, totalUnique }: FooterProps) {
  return (
    <footer className="border-t border-white/20 bg-deep text-canvas">
      <div className="proto-wrap flex flex-col gap-6 py-11 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl text-sm leading-relaxed text-canvas/80">
          <b className="mb-1.5 block font-display text-lg font-medium text-white">
            Transparent Processing Guarantee
          </b>
          Every number on this page comes straight from the loaded JSON (
          <span className="font-mono font-semibold text-lilac tabular-nums">
            {totalRaw}
          </span>{' '}
          raw records,{' '}
          <span className="font-mono font-semibold text-lilac tabular-nums">
            {totalUnique}
          </span>{' '}
          unique). Source rows are never deleted, missing years are never
          invented, and anomalies are flagged instead of silently changed.
          {sourceNote && (
            <span className="mt-2 block text-xs italic text-canvas/60">
              Dataset note: {sourceNote}
            </span>
          )}
        </div>

        <div className="font-mono text-[11px] uppercase leading-8 tracking-[0.18em] text-canvas/65 sm:text-right">
          <div>FileSure · Company Intelligence</div>
          <a
            href="#top"
            className="mt-2 inline-block rounded-full border border-lilac/55 px-5 py-1.5 text-lilac transition-all duration-300 hover:border-orchid hover:bg-orchid hover:text-white"
          >
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
