import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';

interface CountUpProps {
  value: number;
  format?: (n: number) => string;
  duration?: number;
}

/**
 * Count-up that starts when scrolled into view and eases to the exact target.
 * Supports decimals cleanly and always settles on format(value).
 */
export function CountUp({ value, format, duration = 1200 }: CountUpProps) {
  const [display, setDisplay] = useState(value);
  const ref = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplay(value);
      return;
    }

    let raf = 0;
    let observer: IntersectionObserver | null = null;
    const isInteger = Number.isInteger(value);

    const start = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      observer?.disconnect();
      const startTime = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const next = eased * value;
        setDisplay(isInteger ? Math.round(next) : next);
        if (t < 1) {
          raf = requestAnimationFrame(tick);
        } else {
          setDisplay(value);
        }
      };
      setDisplay(0);
      raf = requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === 'undefined') {
      start();
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          start();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);

    return () => {
      observer?.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  // Keep value synced if dataset changes after initial animation
  useEffect(() => {
    if (hasAnimatedRef.current) {
      setDisplay(value);
    }
  }, [value]);

  return (
    <span ref={ref}>
      {format ? format(display) : String(display)}
    </span>
  );
}

export interface RegistryDossierFact {
  label: string;
  value: ReactNode;
}

interface RegistryDossierProps {
  fileLabel: string;
  title: string;
  subtitle: string;
  stamp?: string;
  facts: RegistryDossierFact[];
  footerNote?: string | null;
  className?: string;
}

/**
 * Tilted cream registry dossier card matching the prototype:
 * 3D tilt + light sheen following pointer, inner hairline border,
 * stamp-in badge, 2x2 fact grid, and barcode footer.
 */
export function RegistryDossier({
  fileLabel,
  title,
  subtitle,
  stamp = 'Active',
  facts,
  footerNote,
  className = '',
}: RegistryDossierProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [vars, setVars] = useState<{ rx: number; ry: number; mx: string; my: string }>({
    rx: 0,
    ry: 0,
    mx: '50%',
    my: '-30%',
  });
  const rafRef = useRef(0);
  const canTiltRef = useRef(false);

  useEffect(() => {
    canTiltRef.current =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const handleMouseMove = (e: ReactMouseEvent<HTMLElement>) => {
    if (!canTiltRef.current) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const x = px * 2 - 1;
    const y = py * 2 - 1;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      setVars({
        rx: -y * 5.5,
        ry: x * 7,
        mx: `${(px * 100).toFixed(1)}%`,
        my: `${(py * 100).toFixed(1)}%`,
      });
    });
  };

  const handleMouseLeave = () => {
    cancelAnimationFrame(rafRef.current);
    setVars({ rx: 0, ry: 0, mx: '50%', my: '-30%' });
  };

  return (
    <aside
      ref={ref}
      aria-label="Registry dossier"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`dossier ${className}`.trim()}
      style={
        {
          ['--rx' as string]: `${vars.rx}deg`,
          ['--ry' as string]: `${vars.ry}deg`,
          ['--mx' as string]: vars.mx,
          ['--my' as string]: vars.my,
        } as CSSProperties
      }
    >
      <div className="d-head">
        <span>Registry dossier</span>
        <span>{fileLabel}</span>
      </div>
      <h3 className="dossier-title">{title}</h3>
      <p className="d-sub">{subtitle}</p>
      <div className="stamp">{stamp}</div>
      <div className="d-grid">
        {facts.map((fact) => (
          <div key={fact.label} className="min-w-0">
            <label>{fact.label}</label>
            <strong className="tabular-nums">{fact.value}</strong>
          </div>
        ))}
      </div>
      <div className="d-foot">
        {footerNote ?? 'Every figure is read directly from the loaded filings JSON.'}
        <div className="barcode" aria-hidden="true" />
      </div>
    </aside>
  );
}

interface MarqueeStripProps {
  items: Array<{ text: string; accent?: boolean }>;
}

/**
 * Continuous editorial marquee strip; pauses on hover.
 */
export function MarqueeStrip({ items }: MarqueeStripProps) {
  const repeated = [...items, ...items, ...items, ...items];
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {repeated.map((item, index) => (
          <span key={index}>
            {item.accent ? <b>{item.text}</b> : item.text}
            {' · '}
          </span>
        ))}
      </div>
    </div>
  );
}

interface ChapterHeaderProps {
  number: string;
  kicker: string;
  title: ReactNode;
  description: string;
  dark?: boolean;
}

/**
 * Signature editorial chapter header with oversized outlined italic ghost numeral.
 */
export function ChapterHeader({
  number,
  kicker,
  title,
  description,
  dark = false,
}: ChapterHeaderProps) {
  return (
    <div className={`chapter-head${dark ? ' is-dark' : ''}`}>
      <div className="bignum" aria-hidden="true">
        {number}
      </div>
      <div className="min-w-0">
        <div className="kicker">{kicker}</div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </div>
  );
}
