import Link from 'next/link'

export function GamePreview({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <section className="project-preview" aria-label="Пример результата">
        <p>Для четырёх игроков на одной приставке</p>
        <h2>Архив полярной ночи</h2>
        <p>PlayStation 5 · 2024 · до 4 локальных игроков</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="demo">
      <h2 id="demo">Во что поиграть вчетвером на одной приставке?</h2>
      <p>Так выглядит результат в учебном каталоге на тестовых данных.</p>
      <dl className="game-preview">
        <div>
          <dt>До фильтра</dt>
          <dd>Архив полярной ночи · PC и PlayStation 5</dd>
          <dd>Маяк в облаках · Xbox Series</dd>
        </div>
        <div>
          <dt>После фильтра</dt>
          <dd>Архив полярной ночи · PlayStation 5 · 2024</dd>
        </div>
      </dl>
      <p>
        В поле «Локальных игроков от» введите 4 и нажмите «Применить фильтры». Версия PC исчезнет, потому что у неё нет
        локального кооператива. Режим для четверых на одной приставке может использовать общий экран, поэтому по этому
        фильтру нельзя определить наличие split-screen.
      </p>
      <p>
        <Link href="#docker">Запустить у себя</Link>
      </p>
    </section>
  )
}
