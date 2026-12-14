import { describe, expect, it } from 'vitest'
import { localAuthReturnPath, oauthReturnPath } from './auth-return-path'

describe('возврат в Mandala после входа', () => {
  it('сохраняет локальный путь, запрос и фрагмент', () => {
    const target = '/en/gallery?tag=%D0%B0#item'
    expect(localAuthReturnPath(target, 'en')).toBe(target)
    expect(oauthReturnPath(target, 'en')).toBe(
      '/en/sign-in/complete?callbackUrl=%2Fen%2Fgallery%3Ftag%3D%25D0%25B0%23item',
    )
  })

  it.each(['https://external.test/', '//external.test/', '/%2e%2e//external.test/'])(
    'возвращает на главную локали для внешней цели %s',
    (target) => {
      expect(localAuthReturnPath(target, 'en')).toBe('/en')
    },
  )

  it('возвращает на главную при повторяющемся параметре', () => {
    expect(localAuthReturnPath(['/mandalas', '/shop'], 'ru')).toBe('/')
  })
})
