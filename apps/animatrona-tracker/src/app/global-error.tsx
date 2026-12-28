'use client'

import Link from 'next/link'

// Корневой layout с ChakraProvider может не загрузиться.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ru">
      <body>
        <title>Ошибка загрузки — Animatrona</title>
        <main
          style={{ maxWidth: '32rem', margin: '15vh auto', padding: '1.5rem', fontFamily: 'system-ui, sans-serif' }}
        >
          <h1>Не удалось загрузить страницу</h1>
          <p>Попробуйте ещё раз или вернитесь на главную.</p>
          <button type="button" onClick={reset}>Повторить</button> <Link href="/">На главную</Link>
        </main>
      </body>
    </html>
  )
}
