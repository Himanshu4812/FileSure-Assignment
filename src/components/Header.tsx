import { Database, RotateCcw } from 'lucide-react';

interface HeaderProps {
  activeLabel: string;
  isDefaultSample: boolean;
  hasValidData: boolean;
  onOpenDrawer: () => void;
  onResetSample: () => void;
}

const NAV_ITEMS = [
  { href: '#story', label: 'Story' },
  { href: '#financials', label: 'Financials' },
  { href: '#quality', label: 'Data Quality' },
  { href: '#timeline', label: 'Timeline' },
  { href: '#people', label: 'People & Loans' },
];

export function Header({
  activeLabel,
  isDefaultSample,
  hasValidData,
  onOpenDrawer,
  onResetSample,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex min-w-0 items-center gap-2.5 text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded-lg"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-800 text-white shadow-xs">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M5 18V11M12 18V6M19 18V13"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="font-display text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              FileSure
              <span className="ml-1.5 font-sans text-[11px] font-medium text-blue-700">
                Story
              </span>
            </span>
            <span className="truncate text-[11px] text-slate-500">
              {activeLabel}
            </span>
          </span>
        </a>

        {hasValidData && (
          <nav
            aria-label="Page sections"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {!isDefaultSample && (
            <button
              type="button"
              onClick={onResetSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              title="Restore Tarangini Packaging sample"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sample</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:px-3.5 sm:py-2"
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Load JSON</span>
          </button>
        </div>
      </div>

      {hasValidData && (
        <nav
          aria-label="Mobile section links"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 bg-white/80 px-4 py-2 md:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition-colors active:bg-blue-50 active:text-blue-800"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
