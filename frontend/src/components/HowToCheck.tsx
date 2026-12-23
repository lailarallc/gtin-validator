import styles from './HowToCheck.module.css'

export default function HowToCheck() {
  return (
    <section className={styles.check} aria-labelledby="check-title">
      <h2 id="check-title">How to Check These Figures</h2>
      <ol>
        <li>
          <strong>Work one check digit by hand.</strong> Take the first 11
          digits of the sample&apos;s first row, 61414100001. Add the digits
          in the odd positions and multiply by 3: (6 + 4 + 4 + 0 + 0 + 1) × 3
          = 45. Add the digits in the even positions: 1 + 1 + 1 + 0 + 0 = 3.
          The total is 48, so the check digit is 2, the number that brings it
          up to 50. The full GTIN is 614141000012.
        </li>
        <li>
          <strong>Find a planted error.</strong> Row 10 of the sample has 11
          digits. Open Issues by Severity and it is listed as critical.
        </li>
        <li>
          <strong>Break one yourself.</strong> Paste a GTIN you know is good
          and change its last digit. The validator should flag the check
          digit and show the right one.
        </li>
        <li>
          <strong>Take the code.</strong> The rules and their tests are in the{' '}
          <a
            href="https://github.com/lailarallc/gtin-validator"
            target="_blank"
            rel="noopener noreferrer"
          >
            public repository
          </a>
          . The validator checks format and structure. It does not look a GTIN
          up in any GS1 or retailer database.
        </li>
      </ol>
    </section>
  )
}
