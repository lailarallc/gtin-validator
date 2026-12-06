import styles from './ResultsCTA.module.css'

const CONTACT_URL = 'https://lailarallc.com/contact'

interface Props {
  score: number
  grade: string
  total: number
  criticalCount: number
  warningCount: number
}

function ContactLine() {
  return (
    <a
      className={styles.secondary}
      href={CONTACT_URL}
      target="_blank"
      rel="noopener noreferrer"
    >
      Send me your product file and the retailer you are setting up with, and
      I will write back with the first error I find. No call.
    </a>
  )
}

// Own-data results: the full report follows below this card.
export default function ResultsCTA({
  score,
  grade,
  total,
  criticalCount,
  warningCount,
}: Props) {
  // Prefilled summary only. Nothing is uploaded anywhere.
  const body =
    'Hi Shawn,\r\n\r\n' +
    'I ran my GTINs through your free validator and have a question.\r\n\r\n' +
    `Score: ${score} (Grade ${grade})\r\n` +
    `Total GTINs: ${total}\r\n` +
    `Critical issues: ${criticalCount}\r\n` +
    `Warnings: ${warningCount}\r\n\r\n` +
    'My question:\r\n\r\n\r\n' +
    'Thanks,'
  const mailto = `mailto:shawn@lailarallc.com?subject=${encodeURIComponent(
    'GTIN validator question',
  )}&body=${encodeURIComponent(body)}`

  const questions = (
    <a className={styles.questions} href={mailto}>
      Questions? Email me.
    </a>
  )

  if (criticalCount > 0 || warningCount > 0) {
    return (
      <section
        className={`${styles.cta} ${criticalCount > 0 ? styles.critical : styles.warning}`}
      >
        <h2>
          {criticalCount > 0
            ? `${criticalCount} of your GTINs will be rejected.`
            : `${warningCount} of your GTINs need a fix before you submit.`}
        </h2>
        <p>
          Every issue is listed below, row by row, with the corrected GTINs,
          retailer checklists, and a PDF report to download.
        </p>
        <ContactLine />
        {questions}
      </section>
    )
  }

  return (
    <section className={`${styles.cta} ${styles.clean}`}>
      <h2>Your GTINs are clean.</h2>
      <p>
        GTINs are one field. The expensive misses hide in the rest of your
        product master: dimensions, case packs, GDSN records.
      </p>
      <ContactLine />
      {questions}
    </section>
  )
}

// Sample results: the same full report an uploaded file gets.
export function SampleCTA() {
  return (
    <section className={styles.cta}>
      <h2>This is the full report, on sample data.</h2>
      <p>
        Start over and upload your own file to get the same report: every
        issue row by row, the corrected GTINs, retailer checklists, and the PDF.
      </p>
      <ContactLine />
    </section>
  )
}
