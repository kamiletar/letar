/**
 * Глобальный toaster для уведомлений
 */

import { createAppToaster } from '@letar/ui'

export const EDITOR_TOAST_OFFSET = '--editor-toast-offset'

export const { toaster, Toaster } = createAppToaster({
  toasterOptions: {
    placement: 'bottom-end',
    pauseOnPageIdle: true,
    offsets: { bottom: 'var(--editor-toast-offset, 1rem)', left: '1rem', right: '1rem', top: '1rem' },
  },
  insetInline: '4',
  rootProps: { width: 'sm' },
  isClosable: (toast) => Boolean(toast.closable),
})
