import styles from './loading.module.css'

// Next.js включает этот индикатор в /_global-error без корневого провайдера.
export default function Loading() {
  return (
    <div className={styles.container} role="status" aria-label="Загрузка">
      <span className={styles.spinner} aria-hidden="true" />
    </div>
  )
}
