// Личная классификация не связана с темами отчёта и правами на обмен.
export const contactLabels = ['friend', 'colleague', 'family', 'partner', 'housemate'] as const
export type ContactLabel = typeof contactLabels[number]
