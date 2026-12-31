type PreviewOptions = { localeDetection?: false; localeCookie?: false }

/**
 * Для карточки Telegram язык задаёт URL. Встроенный браузер Telegram и обычные
 * посетители сохраняют настройки приложения, включая cookie и Accept-Language.
 * User-Agent влияет только на локаль и не даёт прав доступа.
 */
export function createPreviewAwareProxy<Request extends { headers: { get(name: string): string | null } }, Result>(
  create: (options: PreviewOptions) => (request: Request) => Result,
) {
  const browser = create({})
  const preview = create({ localeDetection: false, localeCookie: false })

  return (request: Request): Result => {
    const agent = request.headers.get('user-agent') ?? ''
    return /(?:^|\s)TelegramBot(?:[/\s]|$)/i.test(agent) ? preview(request) : browser(request)
  }
}
