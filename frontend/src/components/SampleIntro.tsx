import type { BatchSummary } from '../types'
import styles from './SampleIntro.module.css'

interface Props {
  summary: BatchSummary
  onOwnData: () => void
}

// The page opens on the sample: the answer first, then how to run your own list.
export default function SampleIntro({ summary, onOwnData }: Props) {
  return (
    <section className={styles.intro}>
      <p className={styles.eyebrow}>GTIN Validator · Sample Product List</p>
      <h1 className={styles.lead}>
        {summary.critical_issues} of the {summary.total_gtins} GTINs in this
        sample would be rejected, and {summary.warnings} more need a fix.
      </h1>
      <p className={styles.counted}>
        <span className={styles.tag}>Counted</span> by the validator from the
        sample list, row by row. Every row is in the report below.
      </p>
      <p className={styles.mine}>
        I planted the errors in this list myself: a number one digit short, a
        wrong check digit, the same GTIN on two products. Run your own list
        and you get the same report.
      </p>
      <p className={styles.invented}>
        The sample is an invented product list for an invented food brand,
        and it is a synthetic dataset.
      </p>
      <button className="btn btn-primary" onClick={onOwnData}>
        Check Your Own GTINs
      </button>
    </section>
  )
}
