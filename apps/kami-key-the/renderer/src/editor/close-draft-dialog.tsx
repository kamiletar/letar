import { Button, Dialog, Portal } from '@chakra-ui/react'
import { useRef } from 'react'
import type { CloseRequest } from '../../../shared/ipc-types'

interface CloseDraftDialogProps {
  request: CloseRequest
  saving: boolean
  saveBlocked: boolean
  onCancel: () => void
  onDiscard: () => void
  onSave: () => void
}

export function CloseDraftDialog({ request, saving, saveBlocked, onCancel, onDiscard, onSave }: CloseDraftDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null)
  return (
    <Dialog.Root
      open
      role="alertdialog"
      initialFocusEl={() => cancel.current}
      onOpenChange={(event) => {
        if (!event.open && !saving) { onCancel() }
      }}
      closeOnEscape={!saving}
      closeOnInteractOutside={false}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Сохранить изменения?</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              {request.reason === 'quit'
                ? 'Сохраните черновик перед выходом из приложения.'
                : 'Сохраните черновик перед закрытием редактора.'}
              {saveBlocked && ' Сначала разрешите конфликт раскладок.'}
            </Dialog.Body>
            <Dialog.Footer flexWrap="wrap">
              <Button ref={cancel} variant="ghost" disabled={saving} onClick={onCancel}>
                Продолжить редактирование
              </Button>
              <Button variant="outline" disabled={saving} onClick={onDiscard}>Закрыть без сохранения</Button>
              <Button loading={saving} disabled={saveBlocked} onClick={onSave}>Сохранить</Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
