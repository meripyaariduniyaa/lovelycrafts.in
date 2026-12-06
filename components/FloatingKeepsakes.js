import styles from './FloatingKeepsakes.module.css';

export default function FloatingKeepsakes() {
  return (
    <div className={styles.layer} aria-hidden="true">
      <span className={`${styles.item} ${styles.flower}`}>✿</span>
      <span className={`${styles.item} ${styles.envelope}`}>✉</span>
      <span className={`${styles.item} ${styles.heart}`}>♡</span>
      <span className={`${styles.item} ${styles.sparkle}`}>✦</span>
    </div>
  );
}
