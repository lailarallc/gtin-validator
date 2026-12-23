import styles from './Header.module.css'

export default function Header() {
  return (
    <header className={styles.header}>
      <a
        className={styles.wordmark}
        href="https://lailarallc.com"
        target="_blank"
        rel="noopener noreferrer"
      >
        Lailara LLC
      </a>
      <span className={styles.tool}>GTIN Validator</span>
    </header>
  )
}
