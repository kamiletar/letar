/** Условная сцена для двух участников. В неё не передаётся личный черновик. */
export interface SituationGuide {
  title: string
  intro: string
  mine: string
  theirs: string
  details: { title: string; text: string }[]
}
