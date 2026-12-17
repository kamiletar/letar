import { Button, Dialog, Flex, Portal, Text } from '@chakra-ui/react'
import { useRef } from 'react'
import type { Draft } from './draft-state'

interface DraftConflictDialogProps {
  draft: Draft
  open: boolean
  onOpenChange: (open: boolean) => void
  onChoose: (choice: 'local' | 'external') => void
}

export function DraftConflictDialog({ draft, open, onOpenChange, onChoose }: DraftConflictDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null)
  const compareLayouts = draft.conflicts.includes('layouts')
  const externalActive = draft.current.layouts.find((layout) => layout.name === draft.base.activeLayout)?.name
    ?? draft.current.layouts[0].name
  const localActiveExists = draft.current.layouts.some((layout) => layout.name === draft.current.activeLayout)
  return (
    <Dialog.Root
      lazyMount
      role="alertdialog"
      open={open}
      onOpenChange={(event) => onOpenChange(event.open)}
      initialFocusEl={() => cancel.current}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{compareLayouts ? 'Изменились раскладки' : 'Изменилась активная раскладка'}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              {compareLayouts
                ? (
                  <Flex direction="column" gap="2">
                    <Text>Выберите, какой список раскладок и назначений оставить целиком.</Text>
                    <Text>Мои раскладки — {draft.current.layouts.map((layout) => layout.name).join(', ')}</Text>
                    <Text>Внешние раскладки — {draft.base.layouts.map((layout) => layout.name).join(', ')}</Text>
                  </Flex>
                )
                : <Text>Мой выбор — {draft.current.activeLayout}. Внешний выбор — {externalActive}.</Text>}
            </Dialog.Body>
            <Dialog.Footer flexWrap="wrap">
              <Dialog.ActionTrigger asChild>
                <Button ref={cancel} variant="ghost">Позже</Button>
              </Dialog.ActionTrigger>
              {(compareLayouts || localActiveExists) && (
                <Button variant="outline" onClick={() => onChoose('local')}>
                  {compareLayouts ? 'Оставить мои раскладки' : `Оставить «${draft.current.activeLayout}»`}
                </Button>
              )}
              <Button onClick={() => onChoose('external')}>
                {compareLayouts ? 'Принять внешние раскладки' : `Принять «${externalActive}»`}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
