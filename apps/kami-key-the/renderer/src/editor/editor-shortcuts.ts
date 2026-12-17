type EditorCommand = 'undo' | 'redo' | 'save'

export function getEditorCommand(event: KeyboardEvent): EditorCommand | undefined {
  if (
    !event.ctrlKey || event.altKey || event.metaKey || event.getModifierState('AltGraph')
    || event.isComposing || event.defaultPrevented
  ) {
    return
  }
  if (event.code === 'KeyS' && !event.shiftKey) {
    return 'save'
  }
  const target = event.composedPath()[0]
  if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea'))) {
    return
  }
  if (event.code === 'KeyZ') {
    return event.shiftKey ? 'redo' : 'undo'
  }
  if (event.code === 'KeyY' && !event.shiftKey) {
    return 'redo'
  }
}
