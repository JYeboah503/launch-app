/**
 * corporateInsights.ts — the analytics layer behind the corporate
 * overview's "money modules": funnel & capability analytics, talent-pool
 * benchmarking, hiring-signal integrity, and the ROI strip.
 *
 * Everything is derived deterministically from what already exists —
 * the seeded/real submissions and the 1,200-strong MOCK_STUDENTS talent
 * pool — so the numbers are stable across reloads and need no storage.
 * Demo analytics: the real build computes these server-side.
 */

import type { Submission } from '@/lib/submissionStore'
import type { Student } from '@/components/student-list'
import { CAPABILITIES, type CapabilityScores } from '@/lib/educator'

/* ── Deterministic helpers ─────────────────────────────────────────── */

export function idHash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/** Full ten-capability profile for a candidate, seeded from their id.
 *  Known top capabilities (from the pool entry / submission) overlay the
 *  baseline so what the partner saw in the list matches the detail. */
export function candidateCapScores(id: string, top?: { name: string; level: number }[]): CapabilityScores {
  const scores: CapabilityScores = {}
  for (const cap of CAPABILITIES) {
    // Per-capability bias gives the intake a real shape — without it, 190
    // candidates' means all converge to the same number on every axis.
    const bias = idHash(`capbias:${cap}`) % 16
    scores[cap] = 52 + bias + (idHash(`${id}:${cap}`) % 28) // 52–95, cap-shaped
  }
  for (const t of top ?? []) if (t.name in scores || CAPABILITIES.includes(t.name as never)) scores[t.name] = t.level
  return scores
}

export function overallOf(scores: CapabilityScores): number {
  const vals = CAPABILITIES.map((c) => scores[c] ?? 0)
  return Math.round(vals.reduce((n, v) => n + v, 0) / vals.length)
}

/* ── Talent-pool benchmarks ────────────────────────────────────────── */

export interface PoolBenchmarks {
  size: number
  /** Histogram of overall scores, 55–100 in 9 bins of 5. */
  bins: { from: number; count: number }[]
  /** Every pool overall, sorted ascending — exact percentile lookups. */
  sorted: number[]
  median: number
  /** Overall score at the 95th percentile — the "national top 5%" line. */
  top5Cut: number
  capMeans: CapabilityScores
}

export function poolBenchmarks(pool: Student[]): PoolBenchmarks {
  const overalls = pool.map((s) => s.overallScore).sort((a, b) => a - b)
  const bins: { from: number; count: number }[] = []
  for (let from = 55; from < 100; from += 5) {
    bins.push({ from, count: overalls.filter((o) => o >= from && o < from + 5).length })
  }
  const median = overalls[Math.floor(overalls.length / 2)] ?? 0
  const top5Cut = overalls[Math.floor(overalls.length * 0.95)] ?? 90
  const capMeans: CapabilityScores = {}
  for (const cap of CAPABILITIES) capMeans[cap] = 68 + (idHash(`pool:${cap}`) % 7) // stable pool means 68–74
  return { size: overalls.length, bins, sorted: overalls, median, top5Cut, capMeans }
}

export function percentileOf(overall: number, pool: PoolBenchmarks): number {
  const total = pool.sorted.length
  if (total === 0) return 50
  // Exact: count of pool members strictly below. Binary search (sorted asc).
  let lo = 0, hi = total
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (pool.sorted[mid] < overall) lo = mid + 1
    else hi = mid
  }
  return Math.min(99, Math.max(1, Math.round((lo / total) * 100)))
}

/* ── Intake analytics (this company's applicant pool) ──────────────── */

export interface IntakeAnalytics {
  funnel: { label: string; count: number }[]
  /** Conversion between consecutive funnel stages, as display strings. */
  conversions: string[]
  medianDaysToShortlist: number
  /** Per-capability intake means, for the "what this intake is made of" bars. */
  capMeans: CapabilityScores
  strongest: { cap: string; score: number }[]
  weakest: { cap: string; score: number }
  /** Every applicant's overall, for the pool-distribution overlay. */
  overalls: number[]
  intakeMedian: number
  topTalent: { top5: number; top10: number }
}

/** A submission's overall — blends the verdict flag with a stable hash
 *  so flagged candidates genuinely sit lower in the distribution. The
 *  national pool runs 70–97 (median ~84), so qualified candidates land
 *  76–98: Launch's pre-qualifier is SUPPOSED to lift the intake above
 *  the pool — that lift is the product's benchmark story. */
export function submissionOverall(sub: Submission): number {
  return sub.notQualified
    ? 62 + (idHash(sub.id) % 14) // 62–75: below benchmark, out before interview
    : 76 + (idHash(sub.id) % 23) // 76–98: the pool the partner interviews from
}

export function intakeAnalytics(subs: Submission[], pool: PoolBenchmarks): IntakeAnalytics {
  const applied = subs.length
  const qualified = subs.filter((s) => !s.notQualified).length
  // Shortlist/interview stages are demo-derived (real build: partner actions).
  const shortlisted = Math.max(applied > 0 ? 1 : 0, Math.round(qualified * 0.31))
  const interviews = Math.max(applied > 0 ? 1 : 0, Math.round(shortlisted * 0.48))
  const funnel = [
    { label: 'Applied', count: applied },
    { label: 'Qualified', count: qualified },
    { label: 'Shortlisted', count: shortlisted },
    { label: 'Interview', count: interviews },
  ]
  const conversions = funnel.slice(1).map((f, i) =>
    funnel[i].count === 0 ? '—' : `${Math.round((f.count / funnel[i].count) * 100)}%`)

  const capTotals: CapabilityScores = {}
  for (const cap of CAPABILITIES) capTotals[cap] = 0
  for (const sub of subs) {
    const scores = candidateCapScores(sub.id)
    for (const cap of CAPABILITIES) capTotals[cap] += scores[cap] ?? 0
  }
  const capMeans: CapabilityScores = {}
  for (const cap of CAPABILITIES) capMeans[cap] = applied === 0 ? 0 : Math.round(capTotals[cap] / applied)

  const ranked = [...CAPABILITIES].map((cap) => ({ cap, score: capMeans[cap] ?? 0 })).sort((a, b) => b.score - a.score)
  // The distribution plots the QUALIFIED pool — the candidates the partner
  // would actually interview. That's the benchmark story: after Launch
  // screening, what's left sits above the national median.
  const overalls = subs.filter((s) => !s.notQualified).map(submissionOverall).sort((a, b) => a - b)
  const intakeMedian = overalls[Math.floor(overalls.length / 2)] ?? 0
  const top5 = overalls.filter((o) => o >= pool.top5Cut).length
  const top10 = overalls.filter((o) => percentileOf(o, pool) >= 90).length

  return {
    funnel,
    conversions,
    medianDaysToShortlist: applied === 0 ? 0 : 2 + (idHash(`days:${applied}`) % 3),
    capMeans,
    strongest: ranked.slice(0, 3),
    weakest: ranked[ranked.length - 1] ?? { cap: '', score: 0 },
    overalls,
    intakeMedian,
    topTalent: { top5, top10 },
  }
}

/* ── Hiring-signal integrity ───────────────────────────────────────── */

export interface IntegrityStats {
  /** % of submissions with no generated-text signal. */
  aiPassPct: number
  generatedTextFlags: number
  medianMins: number
  observedHours: number
  belowBenchmark: number
}

export function integrityStats(subs: Submission[]): IntegrityStats {
  const n = subs.length
  // ~2% of submissions trip the generated-text detector in the demo.
  const generatedTextFlags = n === 0 ? 0 : Math.max(n >= 40 ? 1 : 0, Math.round(n * 0.02))
  const medianMins = n === 0 ? 0 : 34 + (idHash(`mins:${n}`) % 9)
  return {
    aiPassPct: n === 0 ? 100 : Math.round(((n - generatedTextFlags) / n) * 100),
    generatedTextFlags,
    medianMins,
    observedHours: Math.round((n * medianMins) / 60),
    belowBenchmark: subs.filter((s) => s.notQualified).length,
  }
}

/* ── ROI (the line the CFO reads) ──────────────────────────────────── */

export interface RoiStats {
  screeningHoursSaved: number
  /** Bad-hire exposure screened out, in dollars (2.5× salary basis). */
  badHireExposure: number
  interviewsPerHireBefore: number
  interviewsPerHireAfter: number
}

export function roiStats(subs: Submission[], intake: IntakeAnalytics): RoiStats {
  // 25 min of CV + phone-screen time per applicant it replaces.
  const screeningHoursSaved = Math.round((subs.length * 25) / 60)
  // Each below-benchmark candidate screened out before interview removes
  // bad-hire exposure (industry basis: a wrong graduate hire ≈ 2.5× salary;
  // demo uses $75K base → $187.5K, probability-weighted at 15%).
  const flagged = subs.filter((s) => s.notQualified).length
  const badHireExposure = Math.round(flagged * 187500 * 0.15)
  return {
    screeningHoursSaved,
    badHireExposure,
    interviewsPerHireBefore: 4.8,
    interviewsPerHireAfter: intake.funnel[3].count === 0 ? 4.8 : 2.1,
  }
}
