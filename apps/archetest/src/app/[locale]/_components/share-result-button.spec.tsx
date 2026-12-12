import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import messages from '../../../../messages/ru.json'
import { ShareResultButton } from './share-result-button'

const mocks = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), share: vi.fn() }))
vi.mock('@/app/_components/ui/toaster', () => ({ toaster: mocks }))
vi.mock('@letar/ui', () => ({ useShare: () => ({ share: mocks.share }) }))

function clickShare() {
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={messages}>
        <ShareResultButton shareText="Попробуйте Архетест." getUrl={() => 'http://localhost/'} />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться тестом' }))
}

describe('публичное приглашение пройти тест', () => {
  beforeEach(() => vi.clearAllMocks())

  it('передаёт публичный адрес, а при отсутствии нативной отправки копирует только ссылку', async () => {
    mocks.share.mockResolvedValue('copied')
    clickShare()
    await waitFor(() => expect(mocks.success).toHaveBeenCalledOnce())
    expect(mocks.share).toHaveBeenCalledExactlyOnceWith({
      title: 'Archetest',
      text: 'Попробуйте Архетест.',
      url: 'http://localhost/',
    }, 'http://localhost/')
  })

  it('после отмены ничего не копирует и не показывает ошибку', async () => {
    mocks.share.mockResolvedValue('aborted')
    clickShare()
    await waitFor(() => expect(mocks.share).toHaveBeenCalledOnce())
    expect(mocks.success).not.toHaveBeenCalled()
    expect(mocks.error).not.toHaveBeenCalled()
  })

  it('показывает ошибку, если браузер не смог открыть отправку или скопировать ссылку', async () => {
    mocks.share.mockRejectedValue(new Error('share and clipboard blocked'))
    clickShare()
    await waitFor(() => expect(mocks.error).toHaveBeenCalledExactlyOnceWith({ title: 'Не удалось поделиться' }))
    expect(mocks.share).toHaveBeenCalledOnce()
    expect(mocks.success).not.toHaveBeenCalled()
  })
})
