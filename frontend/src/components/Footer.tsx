import styles from './Footer.module.css'

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <p>
        Built by{' '}
        <a href="https://lailarallc.com" target="_blank" rel="noopener noreferrer">
          Lailara LLC
        </a>
        : data operations, data and process hygiene, and business intelligence.
      </p>
      <p className={styles.note}>
        The sample product list is invented, and it is a synthetic dataset
        with errors planted on purpose. The checks follow the GS1 General
        Specifications. Not affiliated with GS1 or any retailer.
      </p>
    </footer>
  )
}
