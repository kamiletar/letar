import type { Metadata } from 'next'
import type { ReactNode } from 'react'

/**
 * Кабинет психолога — за авторизацией. Общий layout нужен только ради
 * `noindex`: страницы сами клиентские (`'use client'`), а в клиентском
 * компоненте `metadata` объявить нельзя.
 *
 * Без этого раздел наследовал `index: true` из корневого layout и заявлял себя
 * в выдаче, хотя без сессии отдаёт пустой экран. Обход разрешён в robots.txt,
 * чтобы поисковый робот мог прочитать noindex в гостевом ответе.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function CabinetLayout({ children }: { children: ReactNode }) {
  return children
}
