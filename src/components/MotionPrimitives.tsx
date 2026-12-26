import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { ArrowUp } from 'lucide-react';

interface SpotlightCardProps extends ComponentPropsWithoutRef<'div'> {
  children: ReactNode;
  glowColor?: string;
}

/**
 * 21st.dev-style pointer-tracking spotlight card.
 * Pure CSS custom properties (--mx, --my) so hover glow runs at 60fps with zero re-renders.
 */
export function SpotlightCard({
  children,
  className = '',
  glowColor = 'rgba(139, 61, 206, 0.12)',
  onMouseMove,
  ...rest
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      el.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={`spotlight-card ${className}`}
      style={{ ['--spotlight-color' as string]: glowColor }}
      {...rest}
    >
      {children}
    </div>
  );
}

interface RevealSectionProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Lightweight IntersectionObserver entrance reveal inspired by Awwwards corporate sites.
 * Gracefully degrades to immediately visible when reduced-motion is preferred.
 */
export function RevealSection({
  children,
  className = '',
  delayMs = 0,
}: RevealSectionProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal-block ${visible ? 'is-visible' : ''} ${className}`}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
}

interface SectionEyebrowProps {
  index: string;
  label: string;
  icon?: ReactNode;
  dark?: boolean;
}

/**
 * Numbered editorial section index ("01 — FINANCIAL TRAJECTORY").
 */
export function SectionEyebrow({
  index,
  label,
  icon,
  dark = false,
}: SectionEyebrowProps) {
  return (
    <div
      className={`inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.16em] ${
        dark ? 'text-brand-300' : 'text-ink'
      }`}
    >
      <span
        className={`rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
          dark
            ? 'border-brand-400/40 bg-brand-700/80 text-brand-200'
            : 'border-orchid/30 bg-mint text-brand-900'
        }`}
      >
        {index}
      </span>
      <span
        className={`h-px w-4 ${dark ? 'bg-brand-400/50' : 'bg-orchid/45'}`}
        aria-hidden="true"
      />
      {icon}
      <span>{label}</span>
    </div>
  );
}

/**
 * Floating back-to-top pill appearing once scrolled past the hero.
 * Orchid restyle with optional magnetic hover (fine pointer, no reduced motion).
 */
export function BackToTopPill() {
  const [shown, setShown] = useState(false);
  const canMagneticRef = useRef(false);

  useEffect(() => {
    const onScroll = () => {
      const distFromBottom =
        document.documentElement.scrollHeight -
        (window.scrollY + window.innerHeight);
      setShown(window.scrollY > 520 && distFromBottom > 220);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    canMagneticRef.current =
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (!canMagneticRef.current) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    el.style.transform = `translate(${x * 0.18}px, ${y * 0.25}px)`;
  };

  const handleLeave = (e: MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.transform = '';
  };

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      aria-label="Scroll back to top"
      className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-1.5 rounded-full bg-orchid px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] text-white shadow-[0_16px_32px_-12px_rgba(23,10,43,0.55)] transition-all duration-300 hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-orchid focus-visible:ring-offset-2 focus-visible:ring-offset-canvas ${
        shown
          ? 'translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="hidden sm:inline">Top</span>
    </button>
  );
}
