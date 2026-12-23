import type { ScoreResult } from '../types'
import styles from './ScoreCard.module.css'

function scoreColor(score: number): string {
  // Light tints, readable on the dark forest card. The grade beside it carries the meaning too.
  if (score >= 75) return '#91bbaa'
  if (score >= 50) return '#89c4f8'
  return '#ee91ab'
}

export default function ScoreCard({ score }: { score: ScoreResult }) {
  return (
    <div className={styles.card}>
      <div className={styles.number} style={{ color: scoreColor(score.score) }}>
        {score.score}
      </div>
      <div className={styles.grade}>Grade: {score.grade}</div>
      <div className={styles.interp}>{score.interpretation}</div>
    </div>
  )
}
