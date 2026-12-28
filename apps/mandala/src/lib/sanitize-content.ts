import createDOMPurify from 'dompurify'

let purifier: ReturnType<typeof createDOMPurify> | undefined

/** Очищаем HTML редактора на сервере до передачи в React. */
export function sanitize(content: string): string {
  if (!purifier) {
    // Загружаем DOM только для опубликованной страницы с HTML.
    const { JSDOM }: { JSDOM: new() => { window: Parameters<typeof createDOMPurify>[0] } } = require('jsdom')
    purifier = createDOMPurify(new JSDOM().window)
  }
  return purifier.sanitize(content, { USE_PROFILES: { html: true } })
}
