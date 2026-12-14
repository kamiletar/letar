import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="shell docs-index">
      <h1>Страница не найдена</h1>
      <p>Возможно, адрес изменился. Выберите руководство или вернитесь к началу.</p>
      <ul>
        <li>
          <Link href="/docs">Все руководства</Link>
        </li>
        <li>
          <Link href="/docs/quickstart">Быстрый старт</Link>
        </li>
      </ul>
    </section>
  )
}
