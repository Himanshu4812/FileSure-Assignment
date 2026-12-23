import { useEffect, useState } from 'react';
import { BarChart3, Database, RotateCcw } from 'lucide-react';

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
  const [activeSection, setActiveSection] = useState('#story');

  useEffect(() => {
    if (!hasValidData) {
      setActiveSection('#story');
      return;
    }
    const sections = NAV_ITEMS.map((item) => item.href.slice(1));

    const updateActiveSection = () => {
      let current = sections[0] ?? 'story';
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 150) {
          current = id;
        }
      }
      setActiveSection(`#${current}`);
    };

    updateActiveSection();
    window.addEventListener('scroll', updateActiveSection, { passive: true });
    window.addEventListener('resize', updateActiveSection);
    return () => {
      window.removeEventListener('scroll', updateActiveSection);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, [hasValidData]);

  return (
    <header className="sticky top-0 z-30 border-b border-brand-100/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <a
            href="#top"
            className="flex min-w-0 items-center gap-2.5 rounded-lg text-brand-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-800 text-white shadow-sm ring-1 ring-brand-700/30">
              <BarChart3 className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="font-display text-base font-bold tracking-tight text-brand-950 sm:text-[17px]">
                FileSure
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-600">
                Company Intelligence
              </span>
            </span>
          </a>
          {hasValidData && activeLabel && (
            <span
              title={activeLabel}
              className="hidden max-w-[190px] truncate rounded-full border border-brand-100 bg-brand-50/70 px-2.5 py-1 text-[11px] font-medium text-brand-800 xl:inline-block"
            >
              {activeLabel}
            </span>
          )}
        </div>

        {hasValidData && (
          <nav
            aria-label="Page sections"
            className="hidden items-center gap-0.5 rounded-full border border-brand-100/80 bg-brand-50/50 p-1 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'location' : undefined}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                    active
                      ? 'bg-white text-brand-800 shadow-xs ring-1 ring-brand-100'
                      : 'text-slate-600 hover:bg-white/70 hover:text-brand-900'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {!isDefaultSample && (
            <button
              type="button"
              onClick={onResetSample}
              className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-medium text-brand-800 transition-colors hover:border-brand-300 hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              title="Restore Tarangini Packaging sample"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Sample</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-800 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 sm:px-3.5 sm:py-2"
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Load filings</span>
            <span className="sm:hidden">Load</span>
          </button>
        </div>
      </div>

      {hasValidData && (
        <nav
          aria-label="Mobile section links"
          className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-brand-50 bg-white/80 px-4 py-2 lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'location' : undefined}
                className={`shrink-0 rounded-full px-1.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-brand-800 text-white shadow-xs'
                    : 'border border-brand-100 bg-brand-50/60 text-brand-800/80 active:bg-brand-100'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
