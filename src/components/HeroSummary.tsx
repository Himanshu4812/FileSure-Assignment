import { useRef, useState, type MouseEvent } from 'react';
import type { ProcessedFilingsResult } from '../lib/index.js';
import {
  buildHeroCopy,
  buildKeyTakeaways,
  findAnomalousYears,
  formatDisplayDate,
  formatMoneyAdaptive,
  formatPct,
} from '../utils/storyFormat.js';
import {
  CountUp,
  MarqueeStrip,
  RegistryDossier,
} from './RedesignPrimitives.tsx';

interface HeroSummaryProps {
  result: ProcessedFilingsResult;
  onJumpToFinding: (findingId: string) => void;
}

/**
 * Splits any company name into poster lines without hard-coding a name.
 * Legal suffixes (Private Limited, Pvt Ltd, LLP, etc.) move to the small caps third line.
 */
function splitCompanyName(name: string): {
  line1: string;
  line2: string | null;
  suffix: string | null;
} {
  const trimmed = name.trim();
  const suffixMatch = trimmed.match(
    /\s+(Private Limited|Pvt\.?\s*Ltd\.?|Limited|Ltd\.?|LLP|Inc\.?|PLC)$/i,
  );
  const suffix = suffixMatch ? suffixMatch[1] ?? null : null;
  const base = suffixMatch
    ? trimmed.slice(0, suffixMatch.index).trim()
    : trimmed;
  const words = base.split(/\s+/).filter(Boolean);
  if (words.length <= 1) {
    return { line1: base || trimmed, line2: null, suffix };
  }
  return {
    line1: words[0]!,
    line2: words.slice(1).join(' '),
    suffix,
  };
}

function splitAdaptiveParts(lakhs: number): { num: number; unit: string } {
  if (Math.abs(lakhs) >= 100) {
    return { num: lakhs / 100, unit: 'Cr' };
  }
  return { num: lakhs, unit: 'L' };
}

export function HeroSummary({ result, onJumpToFinding }: HeroSummaryProps) {
  const { summary, capital } = result;
  const heroCopy = buildHeroCopy(result);
  const takeaways = buildKeyTakeaways(result);
  const latest = summary.latestReportedYear;
  const reportedYears = result.financialYears.filter(
    (fy) => fy.status === 'reported' && fy.revenueLakhs !== null,
  );
  const earliest = reportedYears[0] ?? null;
  const anomalousYears = findAnomalousYears(result);
  const criticalFindings = result.findings.filter(
    (finding) => finding.severity === 'critical',
  );

  const latestIdx = latest
    ? result.financialYears.findIndex(
        (fy) => fy.financialYear === latest.financialYear,
      )
    : -1;
  const prevFy = latestIdx > 0 ? result.financialYears[latestIdx - 1] : null;
  const yoyBaseFlagged = Boolean(
    prevFy && anomalousYears.has(prevFy.financialYear),
  );

  const latestProfitNegative =
    latest?.profitLakhs !== null &&
    latest?.profitLakhs !== undefined &&
    latest.profitLakhs < 0;
  const activeDirectors = summary.activeDirectors;
  const latestShareholders = capital.latestReportedShareholders;

  const { line1, line2, suffix } = splitCompanyName(summary.companyName);
  const heroParts =
    latest && latest.revenueLakhs !== null
      ? splitAdaptiveParts(latest.revenueLakhs)
      : null;

  const revParts =
    latest && latest.revenueLakhs !== null
      ? splitAdaptiveParts(latest.revenueLakhs)
      : null;
  const profitParts =
    latest && latest.profitLakhs !== null
      ? splitAdaptiveParts(latest.profitLakhs)
      : null;

  const heroRef = useRef<HTMLDivElement | null>(null);
  const [glowOn, setGlowOn] = useState(false);

  const handleHeroMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    el.style.setProperty('--px', x.toFixed(3));
    el.style.setProperty('--py', y.toFixed(3));
    el.style.setProperty('--gx', `${(e.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty('--gy', `${(e.clientY - rect.top).toFixed(1)}px`);
    if (!glowOn) setGlowOn(true);
  };

  const handleHeroMouseLeave = () => {
    const el = heroRef.current;
    if (!el) return;
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
    setGlowOn(false);
  };

  const marqueeItems = [
    { text: `${summary.totalRawRecords} raw records`, accent: false },
    { text: `${summary.reportedFinancialYearCount} reported FYs`, accent: true },
    {
      text:
        summary.missingFinancialYears.length > 0
          ? `${summary.missingFinancialYears.length} missing FY`
          : 'no missing FYs',
      accent: summary.missingFinancialYears.length > 0,
    },
    { text: `${summary.findingCounts.total} audit findings`, accent: false },
    {
      text: `${criticalFindings.length} critical checks`,
      accent: criticalFindings.length > 0,
    },
    { text: 'zero silent edits', accent: true },
    { text: 'every figure traced', accent: false },
  ];

  const fileNo = `File № ${String(summary.totalRawRecords).padStart(4, '0')}`;

  return (
    <section id="story" className="bg-canvas">
      {/* Full-height dark poster hero */}
      <div
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
        className={`proto-hero${glowOn ? ' glow-on' : ''}`}
      >
        <div className="hero-glow" aria-hidden="true" />

        <div className="proto-hero-inner">
          <div>
            <div className="proto-eyebrow">
              {summary.sourceNote ? (
                <span className="tag">Synthetic sample data</span>
              ) : (
                <span className="tag">Company dossier</span>
              )}
              <span className="ghost">
                Company story · {summary.totalRawRecords} raw record
                {summary.totalRawRecords === 1 ? '' : 's'}
              </span>
            </div>

            <h1 className="proto-h1">
              {line1}
              {line2 && <span className="l2">{line2}</span>}
              {suffix && <span className="l3">{suffix}</span>}
            </h1>

            {heroParts && (
              <div className="hero-story">
                {earliest &&
                  earliest.financialYear !== latest?.financialYear && (
                    <>
                      <span className="from">
                        {formatMoneyAdaptive(earliest.revenueLakhs)}{' '}
                        <span style={{ opacity: 0.65 }}>
                          FY {earliest.financialYear}
                        </span>
                      </span>
                      <span className="arrow" aria-hidden="true">
                        ⟶
                      </span>
                    </>
                  )}
                <span className="to tabular-nums">
                  ₹
                  <CountUp
                    value={heroParts.num}
                    format={(n) => n.toFixed(2)}
                  />{' '}
                  <small>{heroParts.unit}</small>
                </span>
              </div>
            )}

            <p className="hero-sub">
              <b>{heroCopy.tagline}</b> {heroCopy.description}
            </p>

            <div className="hero-meta">
              {summary.incorporationDate && (
                <span>Inc. {formatDisplayDate(summary.incorporationDate)}</span>
              )}
              {summary.firstFinancialYear && summary.lastFinancialYear && (
                <span>
                  FY {summary.firstFinancialYear} → {summary.lastFinancialYear}
                </span>
              )}
              {summary.missingFinancialYears.length > 0 && (
                <span className="warn">
                  ⚠ {summary.missingFinancialYears.length} missing FY ·{' '}
                  {summary.missingFinancialYears[0]}
                </span>
              )}
              {criticalFindings.length > 0 && (
                <span className="crit">
                  {criticalFindings.length} critical finding
                  {criticalFindings.length === 1 ? '' : 's'}
                </span>
              )}
            </div>
          </div>

          <RegistryDossier
            fileLabel={fileNo}
            title={summary.companyName}
            subtitle={
              summary.sourceNote
                ? 'Sample company. Every figure on this page is synthetic and shown exactly as filed.'
                : 'Loaded directly from the supplied filings JSON and shown without silent edits.'
            }
            stamp={activeDirectors.length > 0 ? 'Active' : 'On file'}
            facts={[
              {
                label: 'Incorporated',
                value: summary.incorporationDate
                  ? formatDisplayDate(summary.incorporationDate)
                  : 'N/R',
              },
              {
                label: 'Init. Capital',
                value: formatMoneyAdaptive(capital.initialCapitalLakhs),
              },
              {
                label: 'Raw Filings',
                value: summary.totalRawRecords.toLocaleString('en-IN'),
              },
              {
                label: 'Reported FYs',
                value: `${summary.reportedFinancialYearCount}/${summary.expectedFinancialYearCount}`,
              },
            ]}
            footerNote={`${summary.totalUniqueRecords} unique records · ${summary.findingCounts.total} audit findings documented.`}
          />
        </div>

        <a href="#financials" className="scroll-cue" aria-label="Scroll to financial trajectory">
          <span>Scroll</span>
          <span className="track" aria-hidden="true" />
        </a>
      </div>

      {/* Continuous marquee strip */}
      <MarqueeStrip items={marqueeItems} />

      {/* Oversized KPI strip + Key Takeaways & Critical Panel */}
      <div className="proto-section">
        <div className="proto-wrap">
        <div className="kpis">
          <div className="kpi">
            <label>Latest Revenue</label>
            <div className="v tabular-nums">
              {revParts ? (
                <>
                  ₹
                  <CountUp value={revParts.num} format={(n) => n.toFixed(2)} />{' '}
                  <small>{revParts.unit}</small>
                </>
              ) : (
                '—'
              )}
            </div>
            <p>
              {latest ? (
                <>
                  FY {latest.financialYear}
                  {yoyBaseFlagged ? (
                    <>
                      {' · '}
                      <span className="flag">YoY base flagged</span>
                    </>
                  ) : latest.yoyRevenueChangePct !== null ? (
                    <>
                      {' · '}
                      {formatPct(latest.yoyRevenueChangePct, { showSign: true })}{' '}
                      YoY
                    </>
                  ) : null}
                </>
              ) : (
                'No Accounts filed'
              )}
            </p>
          </div>

          <div className="kpi">
            <label>Latest Profit</label>
            <div
              className={`v tabular-nums${latestProfitNegative ? ' text-alert' : ''}`}
            >
              {profitParts ? (
                <>
                  {profitParts.num < 0 ? '−₹' : '₹'}
                  <CountUp
                    value={Math.abs(profitParts.num)}
                    format={(n) => n.toFixed(2)}
                  />{' '}
                  <small>{profitParts.unit}</small>
                </>
              ) : (
                '—'
              )}
            </div>
            <p>
              {latest && latest.profitMarginPct !== null
                ? `${formatPct(latest.profitMarginPct)} net margin`
                : latest && latest.profitLakhs !== null
                  ? 'Margin not computed'
                  : 'No Profit data'}
              {summary.lossYears.length > 0
                ? ` · ${summary.lossYears.length} loss yr${summary.lossYears.length === 1 ? '' : 's'}`
                : ''}
            </p>
          </div>

          <div className="kpi">
            <label>Shareholders</label>
            <div className="v tabular-nums">
              {latestShareholders !== null ? (
                <CountUp
                  value={latestShareholders}
                  format={(n) => Math.round(n).toLocaleString('en-IN')}
                />
              ) : (
                '—'
              )}
            </div>
            <p>
              {latestShareholders !== null
                ? `Latest reported${capital.latestShareholdersYear ? ` · FY ${capital.latestShareholdersYear}` : ''}`
                : 'No annual return count'}
            </p>
          </div>

          <div className="kpi">
            <label>Active Directors</label>
            <div className="v tabular-nums">
              <CountUp
                value={activeDirectors.length}
                format={(n) => Math.round(n).toLocaleString('en-IN')}
              />
            </div>
            <p title={activeDirectors.join(', ')}>
              {activeDirectors.length > 0
                ? activeDirectors.join(', ')
                : 'No active directors on record'}
            </p>
          </div>
        </div>

        {/* Key Takeaways + Deep Burgundy Critical Box */}
        <div
          className="takeaways"
          style={
            criticalFindings.length === 0
              ? { gridTemplateColumns: '1fr' }
              : undefined
          }
        >
          <div>
            <h3>
              Key <em>takeaways</em>
            </h3>
            {takeaways.map((takeaway, index) => (
              <div key={takeaway.id} className="tk">
                <div className="n">{String(index + 1).padStart(2, '0')}</div>
                <p>
                  <b>{takeaway.label}:</b> {takeaway.text}
                </p>
              </div>
            ))}
          </div>

          {criticalFindings.length > 0 && (
            <aside
              className="critbox"
              role="region"
              aria-label="Critical data findings requiring review"
            >
              <div className="kicker">Needs manual review</div>
              <h3>
                {criticalFindings.length} critical question
                {criticalFindings.length === 1 ? '' : 's'} left open
              </h3>
              {criticalFindings.map((finding) => (
                <button
                  key={finding.id}
                  type="button"
                  onClick={() => onJumpToFinding(finding.id)}
                  className="crit-item"
                >
                  <span className="go" aria-hidden="true">
                    View →
                  </span>
                  <span className="id">{finding.id}</span>
                  <strong>{finding.title}</strong>
                </button>
              ))}
            </aside>
          )}
        </div>
        </div>
      </div>
    </section>
  );
}
