import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { FolderOpen, RotateCcw } from 'lucide-react';

interface HeaderProps {
  activeLabel: string;
  isDefaultSample: boolean;
  hasValidData: boolean;
  onOpenDrawer: () => void;
  onResetSample: () => void;
}

const NAV_ITEMS = [
  { href: '#financials', label: 'Trajectory' },
  { href: '#timeline', label: 'Timeline' },
  { href: '#quality', label: 'Audit' },
  { href: '#years', label: 'Years' },
  { href: '#people', label: 'People & Loans' },
];

const RAIL_ITEMS = [
  { id: 'financials', num: '01', label: 'Trajectory' },
  { id: 'timeline', num: '02', label: 'Timeline' },
  { id: 'quality', num: '03', label: 'Audit' },
  { id: 'years', num: '04', label: 'Years' },
  { id: 'people', num: '05', label: 'People' },
  { id: 'method', num: '06', label: 'Method' },
];

export function Header({
  activeLabel,
  isDefaultSample,
  hasValidData,
  onOpenDrawer,
  onResetSample,
}: HeaderProps) {
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const canMagneticRef = useRef(false);

  useEffect(() => {
    canMagneticRef.current =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    const sectionIds = RAIL_ITEMS.map((item) => item.id);

    const updateOnScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0) {
        setScrollProgress(
          Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)),
        );
      } else {
        setScrollProgress(0);
      }
      setScrolled(window.scrollY > window.innerHeight * 0.82);

      if (!hasValidData) {
        setActiveSection(null);
        return;
      }
      // Last section whose top has crossed the spy line wins; null while no
      // section has been crossed yet (hero) so nothing reads as active.
      let current: string | null = null;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 160) {
          current = id;
        }
      }
      setActiveSection(current ? `#${current}` : null);
    };

    updateOnScroll();
    window.addEventListener('scroll', updateOnScroll, { passive: true });
    window.addEventListener('resize', updateOnScroll);
    return () => {
      window.removeEventListener('scroll', updateOnScroll);
      window.removeEventListener('resize', updateOnScroll);
    };
  }, [hasValidData]);

  const handleLoadMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!canMagneticRef.current) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    el.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
  };

  const handleLoadLeave = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.style.transform = '';
  };

  return (
    <>
      <header className={`site-header${scrolled ? ' scrolled' : ''}`}>
        <div className="header-row">
          <a href="#top" className="logo">
            <span className="mark" aria-hidden="true">
              F
            </span>
            <span className="wordmark">
              FileSure
              <small>Company Intelligence</small>
            </span>
          </a>

          {hasValidData && (
            <nav aria-label="Chapters" className="topnav">
              {NAV_ITEMS.map((item) => {
                const active = activeSection === item.href;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    aria-label={item.label}
                    aria-current={active ? 'location' : undefined}
                    className={`topnav-link${active ? ' on' : ''}`}
                  >
                    <span className="roll" aria-hidden="true">
                      <span>{item.label}</span>
                      <span>{item.label}</span>
                    </span>
                  </a>
                );
              })}
            </nav>
          )}

          <div className="header-controls">
            {hasValidData && activeLabel && (
              <span
                title={activeLabel}
                className="hidden max-w-[220px] items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-1.5 text-[11px] font-semibold text-ink xl:inline-flex"
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-orchid"
                  aria-hidden="true"
                />
                <span className="truncate">{activeLabel}</span>
              </span>
            )}
            {!isDefaultSample && (
              <button
                type="button"
                onClick={onResetSample}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-paper px-3 text-xs font-bold text-ink transition-colors hover:bg-paper-mid"
                title="Restore Tarangini Packaging sample"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sample</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenDrawer}
              onPointerMove={handleLoadMove}
              onPointerLeave={handleLoadLeave}
              className="loadbtn"
            >
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Load filings</span>
              <span className="sm:hidden">Load</span>
            </button>
          </div>
        </div>

        {hasValidData && (
          <nav
            aria-label="Mobile section links"
            className={`no-scrollbar flex items-center gap-1 overflow-x-auto border-t px-4 py-1.5 lg:hidden ${
              scrolled
                ? 'border-line-soft bg-canvas/95 text-ink'
                : 'border-white/25 bg-transparent text-canvas'
            }`}
          >
            {NAV_ITEMS.map((item) => {
              const active = activeSection === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'location' : undefined}
                  className={`inline-flex min-h-[44px] shrink-0 items-center rounded-full px-3 text-[11px] font-bold transition-colors ${
                    active
                      ? 'bg-orchid text-white'
                      : scrolled
                        ? 'border border-line text-ink-muted'
                        : 'border border-white/25 text-canvas/85'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
        )}
      </header>

      <nav className="rail" aria-label="Chapter progress">
        {RAIL_ITEMS.map((item) => {
          const active = activeSection === `#${item.id}`;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={active ? 'location' : undefined}
              className={`rail-link${active ? ' on' : ''}`}
            >
              <i aria-hidden="true" />
              {item.num}
              <span>{item.label}</span>
            </a>
          );
        })}
      </nav>

      <div
        id="progress"
        aria-hidden="true"
        style={{ width: `${scrollProgress}%` }}
      />
    </>
  );
}
