import { useState } from 'react'
import type {
  BeforeAfter,
  CostAssumptions,
  CostEstimate,
  FixRoadmapItem,
  GTIN14Suggestion,
  GTINResult,
  HierarchyAnalysis,
  RetailerChecklist,
  Severity,
} from '../types'
import styles from './AnalysisSections.module.css'

// Column headers. On phones each table stacks its rows, and every body cell
// takes its label from the same list (data-label).
const DETAIL_HEADERS = ['Row', 'GTIN', 'Type', 'Status', 'Issues', 'Corrected']
const CORRECTION_HEADERS = ['Row', 'Current (Before)', 'Corrected (After)', 'Issue']
const PAIR_HEADERS = ['Case GTIN', 'Case Row', 'Unit GTIN', 'Unit Row', 'Indicator']
const COST_HEADERS = ['Category', 'Low Estimate', 'High Estimate']
const GTIN14_HEADERS = ['Indicator', 'GTIN-14', 'Packaging Level']

// A long list that starts open on a computer and folded on a phone, where each
// row stacks into several lines and the lists would add many screens.
function Fold({ summary, children }: { summary: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(
    () => !window.matchMedia('(max-width: 640px)').matches,
  )
  return (
    <details
      className={styles.fold}
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>{summary}</summary>
      {children}
    </details>
  )
}

function effortColor(v: string) {
  return v === 'Low' ? '#00775a' : v === 'Medium' ? '#0c6ead' : '#8f2b4f'
}
function impactColor(v: string) {
  return v === 'High' ? '#8f2b4f' : v === 'Medium' ? '#0c6ead' : '#00775a'
}

// ---------------------------------------------------------------------------
// Issues by Severity
// ---------------------------------------------------------------------------

export function IssuesBySeverity({ results }: { results: GTINResult[] }) {
  const critical = results.filter((r) => r.has_critical)
  const warning = results.filter((r) => r.has_warning && !r.has_critical)
  const info = results.filter(
    (r) => r.issues.length > 0 && !r.has_critical && !r.has_warning,
  )

  function renderGroup(
    items: GTINResult[],
    severity: Severity,
    label: string,
    badgeClass: string,
    desc: string,
  ) {
    if (!items.length) return null
    const rows = items.map((r) => (
          <details key={r.row_number} className={styles.expandable}>
            <summary>
              Row {r.row_number}: {r.raw_input}
            </summary>
            <div className={styles.expandableContent}>
              {r.issues
                .filter(
                  (i) =>
                    severity === 'Critical'
                      ? i.severity === 'Critical'
                      : true,
                )
                .map((issue, idx) => (
                  <div key={idx} style={{ marginBottom: '0.75rem' }}>
                    <div
                      className={
                        issue.severity === 'Critical'
                          ? styles.issueError
                          : styles.issueWarning
                      }
                    >
                      {issue.message}
                    </div>
                    <div className={styles.fix}>
                      <strong>Fix: </strong>
                      {issue.recommendation}
                    </div>
                    <div className={styles.fix}>
                      <strong>Retailer impact: </strong>
                      {issue.retailer_impact}
                    </div>
                  </div>
                ))}
            </div>
          </details>
    ))
    return (
      <>
        <p>
          <span className={`badge ${badgeClass}`}>{label}</span>: {desc}
        </p>
        {severity === 'Info' ? (
          <Fold summary={`${items.length} Rows With Notes`}>{rows}</Fold>
        ) : (
          rows
        )}
      </>
    )
  }

  return (
    <section id="issues" className={styles.section}>
      <h3>Issues by Severity</h3>
      {renderGroup(critical, 'Critical', 'CRITICAL', 'badge-critical', 'These GTINs will be rejected by retailers.')}
      {renderGroup(warning, 'Warning', 'WARNING', 'badge-warning', 'These GTINs may cause problems.')}
      {renderGroup(info, 'Info', 'INFO', 'badge-info', 'Best practice notes.')}
      {!critical.length && !warning.length && !info.length && (
        <div className={styles.success}>All GTINs passed validation with no issues.</div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Full Item Detail
// ---------------------------------------------------------------------------

export function FullItemDetail({ results }: { results: GTINResult[] }) {
  return (
    <section id="detail" className={styles.section}>
      <h3>Full Item Detail</h3>
      <Fold summary={`All ${results.length} Rows`}>
      <div className={styles.tableScroll}>
        <table role="table">
          <thead role="rowgroup">
            <tr role="row">
              {DETAIL_HEADERS.map((h) => (
                <th key={h} role="columnheader">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {results.map((r) => (
              <tr key={r.row_number} role="row">
                <td role="cell" data-label={DETAIL_HEADERS[0]}>{r.row_number}</td>
                <td role="cell" data-label={DETAIL_HEADERS[1]} style={{ fontFamily: 'monospace' }}>{r.raw_input}</td>
                <td role="cell" data-label={DETAIL_HEADERS[2]}>{r.gtin_type}</td>
                <td role="cell" data-label={DETAIL_HEADERS[3]}>
                  {!r.issues.length
                    ? 'Clean'
                    : r.has_critical
                      ? 'Critical'
                      : r.has_warning
                        ? 'Warning'
                        : 'Info'}
                </td>
                <td role="cell" data-label={DETAIL_HEADERS[4]}>{r.issues.length}</td>
                <td role="cell" data-label={DETAIL_HEADERS[5]} style={{ fontFamily: 'monospace' }}>{r.corrected_value || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </Fold>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Check Digit Corrections
// ---------------------------------------------------------------------------

export function CheckDigitCorrections({
  items,
}: {
  items: BeforeAfter[]
}) {
  return (
    <section id="corrections" className={styles.section}>
      <h3>Check Digit Corrections</h3>
      <p>
        These GTINs have incorrect check digits. Always verify corrections
        against your original barcode or GS1 registration before updating your
        product master.
      </p>
      {items.length ? (
        <table role="table">
          <thead role="rowgroup">
            <tr role="row">
              {CORRECTION_HEADERS.map((h) => (
                <th key={h} role="columnheader">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup">
            {items.map((item) => (
              <tr key={item.row} role="row">
                <td role="cell" data-label={CORRECTION_HEADERS[0]}>{item.row}</td>
                <td role="cell" data-label={CORRECTION_HEADERS[1]} style={{ fontFamily: 'monospace' }}>{item.before}</td>
                <td role="cell" data-label={CORRECTION_HEADERS[2]} style={{ fontFamily: 'monospace', fontWeight: 600 }}>{item.after}</td>
                <td role="cell" data-label={CORRECTION_HEADERS[3]}>{item.issue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className={styles.success}>
          No check digit corrections needed. All check digits are valid.
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Packaging Hierarchy
// ---------------------------------------------------------------------------

export function PackagingHierarchy({
  hierarchy,
}: {
  hierarchy: HierarchyAnalysis
}) {
  return (
    <section id="hierarchy" className={styles.section}>
      <h3>Packaging Hierarchy Analysis</h3>
      <p>
        Retailers like Walmart require GTINs at every packaging level: each,
        inner pack, case, and pallet. This analysis checks whether your
        case-level GTIN-14s match up with unit-level GTINs.
      </p>

      {hierarchy.matched_pairs.length > 0 && (
        <>
          <h4>Matched Unit &rarr; Case Pairs</h4>
          <table role="table">
            <thead role="rowgroup">
              <tr role="row">
                {PAIR_HEADERS.map((h) => (
                  <th key={h} role="columnheader">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {hierarchy.matched_pairs.map((p, i) => (
                <tr key={i} role="row">
                  <td role="cell" data-label={PAIR_HEADERS[0]} style={{ fontFamily: 'monospace' }}>{p.case_gtin}</td>
                  <td role="cell" data-label={PAIR_HEADERS[1]}>{p.case_row}</td>
                  <td role="cell" data-label={PAIR_HEADERS[2]} style={{ fontFamily: 'monospace' }}>{p.unit_gtin}</td>
                  <td role="cell" data-label={PAIR_HEADERS[3]}>{p.unit_row}</td>
                  <td role="cell" data-label={PAIR_HEADERS[4]}>{p.indicator}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {hierarchy.orphan_cases.length > 0 && (
        <>
          <h4>Case GTINs Without Matching Unit GTINs</h4>
          {hierarchy.orphan_cases.map((r) => (
            <p key={r.row_number} className={styles.issueWarning}>
              Row {r.row_number}: {r.cleaned}, no matching unit GTIN found
            </p>
          ))}
        </>
      )}

      {hierarchy.units_without_cases.length > 0 && (
        <>
          <h4>Unit GTINs Without Case-Level GTINs</h4>
          <p className="text-muted">
            These items don't have a corresponding GTIN-14 for case/shipping
            identification.
          </p>
          {hierarchy.units_without_cases.map((r) => (
            <p key={r.row_number}>
              Row {r.row_number}: <strong>{r.cleaned}</strong> ({r.gtin_type})
            </p>
          ))}
        </>
      )}

      {!hierarchy.matched_pairs.length && !hierarchy.orphan_cases.length && (
        <div className={styles.success}>
          No GTIN-14 case-level codes found in your data. If you ship to Walmart
          or Costco, you'll likely need case GTINs.
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Executive Summary
// ---------------------------------------------------------------------------

export function ExecutiveSummary({ text }: { text: string }) {
  return (
    <section id="summary" className={styles.section}>
      <h3>Executive Summary</h3>
      <p>Copy this summary and send it to your team. No jargon.</p>
      <div className={styles.summaryBox}>{text}</div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Prioritized Fix Plan
// ---------------------------------------------------------------------------

export function PrioritizedFixPlan({ items }: { items: FixRoadmapItem[] }) {
  return (
    <section id="roadmap" className={styles.section}>
      <h3>Prioritized Fix Plan</h3>
      <p>
        Issues ranked by impact x effort. Start at the top. These are your
        fastest wins with the biggest payoff.
      </p>
      {items.length ? (
        items.map((item, idx) => (
          <details key={item.code} className={styles.expandable}>
            <summary>
              Priority {idx + 1}: {item.action.slice(0, 80)}
              {item.action.length > 80 ? '...' : ''} ({item.count} item
              {item.count !== 1 ? 's' : ''})
            </summary>
            <div className={styles.expandableContent}>
              <div className={styles.roadmapMeta}>
                <div>
                  <strong>Effort</strong>
                  <span style={{ color: effortColor(item.effort) }}>
                    {item.effort}
                  </span>
                  <br />
                  <span className="text-xs">{item.effort_detail}</span>
                </div>
                <div>
                  <strong>Impact</strong>
                  <span style={{ color: impactColor(item.impact) }}>
                    {item.impact}
                  </span>
                  <br />
                  <span className="text-xs">{item.impact_detail}</span>
                </div>
                <div>
                  <strong>Time estimate</strong>
                  <span>{item.time_estimate}</span>
                </div>
              </div>
              <p>
                <strong>Full recommendation:</strong> {item.action}
              </p>
            </div>
          </details>
        ))
      ) : (
        <div className={styles.success}>No issues to fix. Your data is clean.</div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Retailer Readiness
// ---------------------------------------------------------------------------

export function RetailerReadiness({
  checklists,
  selectedRetailer,
}: {
  checklists: Record<string, RetailerChecklist>
  selectedRetailer: string
}) {
  const entries =
    selectedRetailer !== 'All Retailers'
      ? [[selectedRetailer, checklists[selectedRetailer]] as const]
      : Object.entries(checklists)

  return (
    <section id="retailer" className={styles.section}>
      <h3>Retailer Submission Readiness</h3>
      <p>Each retailer has specific GTIN requirements. Here's how your data stacks up.</p>
      {entries.map(([name, checklist]) => {
        if (!checklist) return null
        const statusText = checklist.ready
          ? 'READY'
          : `${checklist.passed}/${checklist.total} checks passed`
        return (
          <div
            key={name}
            className={`${styles.retailerCard} ${checklist.ready ? styles.retailerReady : styles.retailerNotReady}`}
          >
            <strong>{name}</strong>:{' '}
            {checklist.ready ? '✓ ' : '✗ '}
            {statusText}
            <br />
            <span className="text-muted">{checklist.profile.description}</span>
            <div style={{ marginTop: '0.5rem' }}>
              {checklist.checks.map((c, i) => (
                <div key={i} className={styles.checkItem}>
                  {c.passed ? '✓' : '✗'} {c.check}: <em>{c.detail}</em>
                </div>
              ))}
            </div>
            {checklist.profile.notes && (
              <p className="text-xs" style={{ marginTop: '0.5rem' }}>
                {checklist.profile.notes}
              </p>
            )}
          </div>
        )
      })}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Cost of Inaction
// ---------------------------------------------------------------------------

export function CostOfInaction({ cost }: { cost: CostEstimate | null }) {
  if (!cost) {
    return (
      <section id="cost" className={styles.section}>
        <h3>Estimated Cost of Inaction</h3>
        <div className={styles.success}>No cost estimates: no issues detected.</div>
      </section>
    )
  }
  return <CostOfInactionBody cost={cost} />
}

function CostOfInactionBody({ cost }: { cost: CostEstimate }) {
  const [a, setA] = useState<CostAssumptions>(cost.assumptions)
  const d = cost.drivers

  // Recompute client-side from driver counts × current assumptions so the
  // totals track edits. Mirrors estimate_cost_of_inaction in gtin_core.py.
  const chargebackLow = Math.round(d.critical_count * a.chargeback_per_item_low)
  const chargebackHigh = Math.round(d.critical_count * a.chargeback_per_item_high)
  const delayedSkus = Math.round(d.critical_count * a.delayed_sku_fraction)
  const delayLow = Math.round(delayedSkus * a.delayed_launch_per_sku_low)
  const delayHigh = Math.round(delayedSkus * a.delayed_launch_per_sku_high)
  const reworkHours = Math.round(
    d.critical_count * a.rework_hours_per_critical +
      d.warning_count * a.rework_hours_per_warning,
  )
  const reworkCost = Math.round(reworkHours * a.rework_rate_per_hour)
  const annualLow = chargebackLow + delayLow + reworkCost
  const annualHigh = chargebackHigh + delayHigh + reworkCost

  const set = (key: keyof CostAssumptions, value: string) => {
    const v = parseFloat(value)
    setA((prev) => ({ ...prev, [key]: Number.isFinite(v) ? v : 0 }))
  }
  const usd = (n: number) => `$${n.toLocaleString()}`

  const fields: { key: keyof CostAssumptions; label: string }[] = [
    { key: 'chargeback_per_item_low', label: 'Chargeback per invalid item, low ($)' },
    { key: 'chargeback_per_item_high', label: 'Chargeback per invalid item, high ($)' },
    { key: 'delayed_launch_per_sku_low', label: 'Delayed launch per SKU, low ($)' },
    { key: 'delayed_launch_per_sku_high', label: 'Delayed launch per SKU, high ($)' },
    { key: 'rework_rate_per_hour', label: 'Manual rework ($/hour)' },
    { key: 'growth_multiplier_low', label: 'Growth multiplier, low (×)' },
    { key: 'growth_multiplier_high', label: 'Growth multiplier, high (×)' },
  ]

  return (
    <section id="cost" className={styles.section}>
      <h3>Estimated Cost of Inaction</h3>
      <p>
        These figures are your assumptions run through simple arithmetic, not
        sourced facts. Edit any assumption to match your own retailer terms and
        the totals recalculate as you type.
      </p>
      <div className={styles.costGrid}>
        <div className={styles.costCard}>
          <div className={styles.costNumber}>
            {usd(annualLow)} - {usd(annualHigh)}
          </div>
          <div>Estimated annual cost of unresolved GTIN issues</div>
        </div>
        <div className={styles.costCard}>
          <div className={styles.costNumber}>{reworkHours} hours/year</div>
          <div>Manual rework from GTIN problems</div>
        </div>
      </div>

      <details className={styles.expandable}>
        <summary>
          Assumptions (editable): {d.critical_count} critical and{' '}
          {d.warning_count} warning item(s) drive these numbers
        </summary>
        <div className={styles.expandableContent}>
          <div className={styles.assumptionGrid}>
            {fields.map((f) => (
              <label key={f.key}>
                {f.label}
                <input
                  type="number"
                  min={0}
                  value={a[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                />
              </label>
            ))}
          </div>
          <button
            type="button"
            className="btn"
            style={{ marginTop: '0.75rem' }}
            onClick={() => setA(cost.assumptions)}
          >
            Reset to defaults
          </button>
        </div>
      </details>

      <h4>Breakdown</h4>
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            {COST_HEADERS.map((h) => (
              <th key={h} role="columnheader">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr role="row">
            <td role="cell">Chargebacks from invalid GTINs ({d.critical_count} items)</td>
            <td role="cell" data-label={COST_HEADERS[1]}>{usd(chargebackLow)}</td>
            <td role="cell" data-label={COST_HEADERS[2]}>{usd(chargebackHigh)}</td>
          </tr>
          <tr role="row">
            <td role="cell">Delayed launches ({delayedSkus} SKUs)</td>
            <td role="cell" data-label={COST_HEADERS[1]}>{usd(delayLow)}</td>
            <td role="cell" data-label={COST_HEADERS[2]}>{usd(delayHigh)}</td>
          </tr>
          <tr role="row">
            <td role="cell">Manual rework ({reworkHours} hrs)</td>
            <td role="cell" data-label={COST_HEADERS[1]}>{usd(reworkCost)}</td>
            <td role="cell" data-label={COST_HEADERS[2]}>{usd(reworkCost)}</td>
          </tr>
        </tbody>
      </table>
      <p style={{ marginTop: '0.75rem', color: 'var(--color-cost-text)', fontWeight: 500 }}>
        Assumption: at 2× your current SKU count ({d.total_gtins * 2} SKUs) with
        additional retailers, these costs are assumed to scale{' '}
        {a.growth_multiplier_low}-{a.growth_multiplier_high}×. Adjust the
        multiplier above to your own retailer mix.
      </p>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Case GTIN Generator
// ---------------------------------------------------------------------------

export function CaseGTINGenerator({
  suggestions,
}: {
  suggestions: GTIN14Suggestion[]
}) {
  return (
    <section id="gtin14" className={styles.section}>
      <h3>Case GTIN-14 Generator</h3>
      <p>
        Unit-level GTINs that don't have a corresponding case-level GTIN-14.
        Below are the GTIN-14s you'd need to create for each packaging level.
      </p>
      {suggestions.length ? (
        <>
          <p>
            <strong>{suggestions.length} unit GTIN(s)</strong> need case-level
            GTIN-14s.
          </p>
          <Fold summary={`${suggestions.length} Unit GTINs`}>
          {suggestions.map((s) => (
            <details key={s.row} className={styles.expandable}>
              <summary>
                Row {s.row}: {s.unit_gtin} ({s.unit_type})
              </summary>
              <div className={styles.expandableContent}>
                <table role="table">
                  <thead role="rowgroup">
                    <tr role="row">
                      {GTIN14_HEADERS.map((h) => (
                        <th key={h} role="columnheader">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {Object.entries(s.indicators).map(([ind, info]) => (
                      <tr key={ind} role="row">
                        <td role="cell" data-label={GTIN14_HEADERS[0]}>{ind}</td>
                        <td role="cell" data-label={GTIN14_HEADERS[1]} style={{ fontFamily: 'monospace' }}>{info.gtin14}</td>
                        <td role="cell" data-label={GTIN14_HEADERS[2]}>{info.label}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs" style={{ marginTop: '0.5rem' }}>
                  Most commonly, indicator 1 = case. Copy the GTIN-14 you need
                  and add it to your product master.
                </p>
              </div>
            </details>
          ))}
          </Fold>
        </>
      ) : (
        <div className={styles.success}>
          All unit GTINs have matching case-level GTIN-14s, or no valid unit
          GTINs were found.
        </div>
      )}
    </section>
  )
}
