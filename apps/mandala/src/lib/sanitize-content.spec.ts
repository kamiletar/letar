import { expect, it } from 'vitest'
import { sanitize } from './sanitize-content'

it('сохраняет разметку страницы и удаляет исполняемый HTML', () => {
  const clean = sanitize('<p onclick="alert(1)">Текст <a href="/shop/">каталог</a></p><script>alert(2)</script>')
  expect(clean).toBe('<p>Текст <a href="/shop/">каталог</a></p>')
})
