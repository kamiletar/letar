import { describe, expect, it } from 'vitest'
import { createPreviewAwareProxy } from './telegram-preview'

describe('createPreviewAwareProxy', () => {
  const proxy = createPreviewAwareProxy((options) => () => options)

  it.each(['TelegramBot (like TwitterBot)', 'TelegramBot/1.0', 'Mozilla/5.0 telegrambot'])(
    'для %s отключает определение языка и запись cookie',
    (agent) => {
      expect(proxy({ headers: { get: () => agent } })).toEqual({ localeDetection: false, localeCookie: false })
    },
  )

  it.each([null, 'Mozilla/5.0', 'Telegram/11.0', 'NotTelegramBot', 'TelegramBotBrowser'])(
    'не меняет настройки посетителя %s',
    (agent) => {
      expect(proxy({ headers: { get: () => agent } })).toEqual({})
    },
  )
})
