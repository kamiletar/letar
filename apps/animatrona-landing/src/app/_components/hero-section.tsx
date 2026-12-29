import type { ParsedRelease } from '@/types/release'
import { FamilySection } from './family-section'
import styles from './family.module.css'

export function HeroSection({ release }: { release: ParsedRelease | null }) {
  return (
    <section className={styles.hero} id="family" aria-labelledby="family-heading">
      <div className={styles.wrap}>
        <h1 id="family-heading">
          Ваше аниме в <span>Animatrona</span>
        </h1>
        <p className={styles.lead}>Выберите, где и как смотреть серии.</p>
        <FamilySection release={release} />
      </div>
    </section>
  )
}
