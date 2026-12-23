'use client'

/**
 * Corporate overview "money modules" — the four panels a corporate buyer
 * is paying for: the hiring funnel, what this intake is made of, where
 * it sits against the whole Launch talent pool, and the integrity of the
 * signal itself. Presentational only; all numbers arrive via props from
 * lib/corporateInsights.ts.
 *
 * Register: existing corporate tokens only — white corp-cards on cream,
 * navy data ink, teal reserved for success, wine for risk, Newsreader
 * headlines with the full stop, mono eyebrows.
 */

import { CAPABILITY_SHORT } from '@/lib/educator'
import { ProgressRing } from '@/components/educator/charts'
import { AnimatedCounter } from '@/components/motion'
import type { IntakeAnalytics, IntegrityStats, PoolBenchmarks, RoiStats } from '@/lib/corporateInsights'

/* ── Funnel ────────────────────────────────────────────────────────── */

export function FunnelBars({ intake }: { intake: IntakeAnalytics }) {
  const max = Math.max(1, intake.funnel[0].count)
  return (
    <div>
      {intake.funnel.map((stage, i) => (
        <div key={stage.label}>
          {i > 0 && (
            <div className="editorial-mono" style={{ color: 'var(--lq-ink-3)', fontSize: 10, padding: '2px 0 2px 2px' }}>
              ↓ {intake.conversions[i - 1]}
            </div>
          )}
          <div className="flex items-center gap-3">
            <span className="editorial-mono" style={{ width: 86, flexShrink: 0, color: 'var(--lq-ink-2)' }}>{stage.label}</span>
            <div style={{ flex: 1, height: 22, background: 'var(--lq-line)', borderRadius: 3, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.max(3, (stage.count / max) * 100)}%`,
                  height: '100%',
                  background: i === 0 ? 'rgba(10,42,107,0.35)' : i === 1 ? 'rgba(10,42,107,0.6)' : 'var(--launch-navy)',
                  borderRadius: 3,
                  transition: 'width 600ms cubic-bezier(0.22,1,0.36,1)',
                }}
              />
            </div>
            <span className="editorial-stat" style={{ width: 44, textAlign: 'right', fontSize: 17, color: 'var(--launch-navy)' }}>
              {stage.count}
            </span>
          </div>
        </div>
      ))}
      <div className="editorial-mono mt-3 pt-3 border-t border-[var(--lq-line)]" style={{ color: 'var(--lq-ink-3)' }}>
        Median {intake.medianDaysToShortlist} days from submission to shortlist
      </div>
    </div>
  )
}

/* ── Intake capability profile vs pool mean ────────────────────────── */

export function CapabilityBenchBars({ intake, pool }: { intake: IntakeAnalytics; pool: PoolBenchmarks }) {
  const rows = [...intake.strongest.map((r) => ({ ...r, tone: 'strong' as const })), { ...intake.weakest, tone: 'weak' as const }]
  return (
    <div>
      {rows.map((r) => {
        const poolMean = pool.capMeans[r.cap] ?? 70
        const weak = r.tone === 'weak'
        return (
          <div key={r.cap} className="flex items-center gap-3 py-[7px]">
            <span className="editorial-mono truncate" style={{ width: 108, flexShrink: 0, color: weak ? 'var(--launch-danger)' : 'var(--lq-ink-2)' }}>
              {CAPABILITY_SHORT[r.cap] ?? r.cap}
            </span>
            <div style={{ flex: 1, height: 10, background: 'var(--lq-line)', borderRadius: 3, position: 'relative' }}>
              <div
                style={{
                  width: `${r.score}%`, height: '100%', borderRadius: 3,
                  background: weak ? 'var(--launch-danger)' : 'var(--launch-navy)',
                  opacity: weak ? 0.75 : 1,
                }}
              />
              {/* Pool-mean tick */}
              <div
                title={`Launch pool mean ${poolMean}`}
                style={{
                  position: 'absolute', top: -3, bottom: -3, left: `${poolMean}%`,
                  width: 0, borderLeft: '2px dashed rgba(14,24,51,0.45)',
                }}
              />
            </div>
            <span className="editorial-stat" style={{ width: 34, textAlign: 'right', fontSize: 15, color: weak ? 'var(--launch-danger)' : 'var(--launch-navy)' }}>
              {r.score}
            </span>
          </div>
        )
      })}
      <div className="editorial-mono mt-3 pt-3 border-t border-[var(--lq-line)]" style={{ color: 'var(--lq-ink-3)' }}>
        ▮ this intake &nbsp;·&nbsp; ┊ Launch pool mean &nbsp;·&nbsp; development focus in red
      </div>
    </div>
  )
}

/* ── Talent-pool distribution ──────────────────────────────────────── */

export function PoolDistribution({ intake, pool }: { intake: IntakeAnalytics; pool: PoolBenchmarks }) {
  const W = 560, H = 128, PAD = 8
  const maxCount = Math.max(...pool.bins.map((b) => b.count), 1)
  const x = (score: number) => PAD + ((score - 55) / 45) * (W - PAD * 2)
  const y = (count: number) => H - 18 - (count / maxCount) * (H - 34)
  // Smooth-ish area path across bin midpoints.
  const pts = pool.bins.map((b) => [x(b.from + 2.5), y(b.count)] as const)
  const area = `M ${x(55)} ${H - 18} L ${pts.map(([px, py]) => `${px} ${py}`).join(' L ')} L ${x(100)} ${H - 18} Z`
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} aria-hidden>
        <line x1={PAD} x2={W - PAD} y1={H - 18} y2={H - 18} stroke="var(--lq-line-2)" />
        <path d={area} fill="rgba(10,42,107,0.1)" stroke="rgba(10,42,107,0.35)" strokeWidth="1.5" />
        {/* Pool median */}
        <line x1={x(pool.median)} x2={x(pool.median)} y1={14} y2={H - 18} stroke="rgba(14,24,51,0.4)" strokeDasharray="3 4" />
        <text x={x(pool.median) - 4} y={11} textAnchor="end" fontSize="9.5" fill="rgba(14,24,51,0.55)" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.06em' }}>
          POOL {pool.median}
        </text>
        {/* Intake median */}
        {intake.overalls.length > 0 && (
          <>
            <line x1={x(intake.intakeMedian)} x2={x(intake.intakeMedian)} y1={14} y2={H - 18} stroke="var(--launch-navy)" strokeWidth="2.5" />
            <text x={x(intake.intakeMedian) + 5} y={11} fontSize="9.5" fill="var(--launch-navy)" fontWeight="700" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.06em' }}>
              YOUR QUALIFIED {intake.intakeMedian}
            </text>
          </>
        )}
        {/* Top-5% shade */}
        <rect x={x(pool.top5Cut)} y={14} width={Math.max(0, x(100) - x(pool.top5Cut))} height={H - 32} fill="rgba(10,42,107,0.06)" />
        <text x={x(pool.top5Cut) + 4} y={H - 23} fontSize="9.5" fill="rgba(14,24,51,0.55)" style={{ fontFamily: 'var(--font-mono)', letterSpacing: '0.06em' }}>
          TOP 5%
        </text>
        {/* This intake's candidates as dots along the baseline */}
        {intake.overalls.map((o, i) => (
          <circle key={i} cx={x(o)} cy={H - 10} r={2.3} fill="var(--launch-navy)" opacity={0.42} />
        ))}
      </svg>
      <div className="flex flex-wrap gap-2 mt-3">
        <span className="corp-chip">{intake.topTalent.top5} in the national top 5%</span>
        <span className="corp-chip">{intake.topTalent.top10} in the top 10%</span>
        {intake.overalls.length > 0 && (
          <span className="corp-chip">
            Qualified median {intake.intakeMedian} vs pool {pool.median}
            {intake.intakeMedian >= pool.median ? ` · +${intake.intakeMedian - pool.median}` : ''}
          </span>
        )}
      </div>
      <p className="editorial-mono mt-3" style={{ color: 'var(--lq-ink-3)' }}>
        Your qualified candidates (dots) against {pool.size.toLocaleString('en-AU')} assessed candidates in the Launch pool
      </p>
    </div>
  )
}

/* ── Hiring-signal integrity ───────────────────────────────────────── */

export function IntegrityPanel({ integrity }: { integrity: IntegrityStats }) {
  const rows = [
    { label: 'Generated-text flags', value: integrity.generatedTextFlags === 0 ? 'None' : `${integrity.generatedTextFlags} held for review`, risk: integrity.generatedTextFlags > 0 },
    { label: 'Median observed reasoning', value: `${integrity.medianMins} min per scenario`, risk: false },
    { label: 'Observed reasoning, total', value: `${integrity.observedHours} hours this intake`, risk: false },
    { label: 'Below benchmark, screened out', value: `${integrity.belowBenchmark} before interview`, risk: false },
  ]
  return (
    <div className="flex gap-6 items-start">
      <div style={{ flexShrink: 0, textAlign: 'center' }}>
        <ProgressRing pct={integrity.aiPassPct} size={96} label="AI-integrity" />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-3 py-[6.5px] border-b border-[var(--lq-line)] last:border-b-0">
            <span className="text-xs" style={{ color: 'var(--lq-ink-2)' }}>{r.label}</span>
            <span className="text-xs font-semibold" style={{ color: r.risk ? 'var(--launch-danger)' : 'var(--lq-ink)', textAlign: 'right' }}>{r.value}</span>
          </div>
        ))}
        <p className="editorial-mono mt-3" style={{ color: 'var(--lq-ink-3)' }}>
          Scored on observed reasoning in timed scenarios — not a CV
        </p>
      </div>
    </div>
  )
}

/* ── ROI strip (the line the CFO reads) ────────────────────────────── */

export function RoiStrip({ roi }: { roi: RoiStats }) {
  const money = roi.badHireExposure >= 1000000
    ? `$${(roi.badHireExposure / 1000000).toFixed(1)}M`
    : roi.badHireExposure >= 1000
      ? `$${Math.round(roi.badHireExposure / 1000)}K`
      : `$${roi.badHireExposure}`
  const stats: { value: React.ReactNode; label: string }[] = [
    {
      value: <><AnimatedCounter key={roi.screeningHoursSaved} value={roi.screeningHoursSaved} duration={1100} /> hrs</>,
      label: 'CV screening replaced by scored scenarios',
    },
    {
      value: money,
      label: 'Bad-hire exposure screened out before interview',
    },
    {
      value: <>{roi.interviewsPerHireBefore} → {roi.interviewsPerHireAfter}</>,
      label: 'Interviews per hire, CV-screened vs Launch-ranked',
    },
  ]
  return (
    <section
      className="rounded-2xl px-6 sm:px-8 py-7"
      style={{ background: 'linear-gradient(135deg, #0a2a6b, #1a3f8a)', color: '#fdfbf4' }}
    >
      <div className="editorial-mono mb-5" style={{ color: 'rgba(253,251,244,0.7)' }}>
        What this intake saved you
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {stats.map((s) => (
          <div key={s.label}>
            <div className="editorial-stat" style={{ fontSize: 'clamp(26px, 2.6vw, 38px)', lineHeight: 1, color: '#fdfbf4' }}>
              {s.value}
            </div>
            <div className="mt-2 text-xs" style={{ color: 'rgba(253,251,244,0.75)', lineHeight: 1.5, maxWidth: '26ch' }}>
              {s.label}
            </div>
          </div>
        ))}
      </div>
      <div className="editorial-mono mt-5 pt-4" style={{ color: 'rgba(253,251,244,0.55)', borderTop: '1px solid rgba(253,251,244,0.18)' }}>
        Basis: 25 min screening per applicant · wrong graduate hire ≈ 2.5× salary (demo assumptions)
      </div>
    </section>
  )
}
