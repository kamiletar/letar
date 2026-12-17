/**
 * Страница редактора маппингов
 *
 * Оркестратор: config state, undo/redo (max 50), dirty detection,
 * горячие клавиши Ctrl+S/Z/Y/Escape (только пока страница активна — см. `isActive`).
 *
 * Toast-уведомления, валидация импорта, flash-анимация клавиш.
 */

import { Box, Button, Dialog, Flex, Portal } from '@chakra-ui/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CloseRequest, HotkeyRegistrationStatus, SymbolEntry } from '../../../shared/ipc-types'
import { firstReservedMapping, reservedShortcut } from '../../../shared/reserved-shortcuts'
import type { KeymapConfig, KeyMapping } from '../../../src/types'
import { toaster } from '../lib/toaster'
import { ActionBar } from './action-bar'
import { CloseDraftDialog } from './close-draft-dialog'
import { DraftConflictDialog } from './draft-conflict-dialog'
import {
  editorHistoryDepth,
  type EditorRoute,
  parseRoute,
  pushRouteToLocation,
  stepBack,
  syncRouteToLocation,
} from './editor-route'
import { getEditorCommand } from './editor-shortcuts'
import { HotkeyRegistrationNotice } from './hotkey-registration-notice'
import { KeyPage } from './key-page'
import { displayChar, findKeyByVk } from './keyboard-data'
import { KeyboardView } from './keyboard-view'
import { LayoutTabs } from './layout-tabs'
import { describeSymbolConflict, findSymbolConflict } from './symbol-conflict'

import { type Draft, edit, initial, receive, resolveConflict, same, travel, valid } from './draft-state'

/** Глубина route — 0 клавиатура, 1 выбрана клавиша, 2 ещё открыта категория пикера */
function routeDepth(route: EditorRoute): number {
  if (route.keyVk == null) {
    return 0
  }
  return route.category == null ? 1 : 2
}

function describeReservedAssignment({ vk, slot, reason }: { vk: number; slot: 'char' | 'shiftChar'; reason: string }) {
  const key = findKeyByVk(vk)
  const label = vk === 0xc0 ? 'Ё' : key?.label || 'VK ' + vk.toString(16).toUpperCase()
  return (slot === 'shiftChar' ? 'AltGr + Shift + ' : 'AltGr + ') + label + ' — ' + reason
}

interface EditorPageProps {
  isActive: boolean
}

/** Валидация структуры импортируемой раскладки */
function validateImportData(data: unknown): data is { name: string; mappings: KeyMapping[] } {
  if (!data || typeof data !== 'object') {
    return false
  }
  const d = data as Record<string, unknown>
  if (typeof d.name !== 'string' || !d.name.trim()) {
    return false
  }
  if (!Array.isArray(d.mappings)) {
    return false
  }
  for (const m of d.mappings) {
    if (!m || typeof m !== 'object') {
      return false
    }
    if (typeof (m as Record<string, unknown>).vk !== 'number') {
      return false
    }
    if (typeof (m as Record<string, unknown>).char !== 'string') {
      return false
    }
    if (typeof (m as Record<string, unknown>).label !== 'string') {
      return false
    }
  }
  return true
}

export function EditorPage({ isActive }: EditorPageProps) {
  const [draft, update] = useState<Draft>()
  const [conflictOpen, setConflictOpen] = useState(false)
  const [closeRequest, setCloseRequest] = useState<CloseRequest | null>(null)
  const [closeSaving, setCloseSaving] = useState(false)
  const config = draft?.current
  const [tab, select] = useState<string>()
  const activeLayoutIndex = config
    ? Math.max(
      0,
      config.layouts.findIndex((l) =>
        l.name === (config.layouts.some((t) => t.name === tab) ? tab : config.activeLayout)
      ),
    )
    : 0
  const setConfig = useCallback((next: KeymapConfig) => update((d) => d && edit(d, next)), [])
  const pending = useRef<{ config: KeymapConfig; acknowledged: boolean } | null>(null)
  const [registration, setRegistration] = useState<HotkeyRegistrationStatus>()
  const [removePair, setRemovePair] = useState<{ layout: string; vk: number; char: string; shiftChar: string }>()
  const removeTrigger = useRef<HTMLButtonElement>(null)
  const cancelRemoval = useRef<HTMLButtonElement>(null)
  const [symbols, setSymbols] = useState<SymbolEntry[]>([])
  const editorRoot = useRef<HTMLDivElement>(null)
  const focusOnReturn = useRef<number | null>(null)
  const restoringHistory = useRef(false)
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  const selectedKey = route.keyVk != null ? findKeyByVk(route.keyVk) ?? null : null
  const [flashVk, setFlashVk] = useState<number | null>(null)
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    let live = true
    const stop = window.electronAPI.on.configChanged((base) => {
      const sent = pending.current
      if (sent && same(sent.config, base)) { sent.acknowledged = true }
      update((d) => d ? receive(d, base, sent?.config) : initial(base))
    })
    void window.electronAPI.config.get().then((c) => {
      if (live) { update((d) => d ?? initial(c)) }
    })
    void window.electronAPI.symbols.getAll().then((s) => {
      if (live) { setSymbols(s) }
    })
    return () => {
      live = false
      stop()
    }
  }, [])

  useEffect(() => {
    let current = true
    const unsubscribe = window.electronAPI.on.hotkeyRegistrationChanged((status) => {
      current = false
      setRegistration(status)
    })
    void window.electronAPI.system.getHotkeyRegistrationStatus().then((status) => {
      if (current) { setRegistration(status) }
    })
    return () => {
      current = false
      unsubscribe()
    }
  }, [])

  // Зеркалим route в адресную строку — только пока страница активна, иначе перезапишет #settings.
  // Шаг «вглубь» (выбрали клавишу/категорию) — новая запись истории, чтобы аппаратная/браузерная
  // кнопка «Назад» (main/background.ts app-command, popstate ниже) могла его отменить; шаг «наружу»
  // или на то же место — замена текущей записи, отдельного «назад»-состояния для него не нужно.
  const prevRouteRef = useRef(route)
  useEffect(() => {
    if (!isActive) {
      return
    }
    if (restoringHistory.current) {
      restoringHistory.current = false
      prevRouteRef.current = route
      return
    }
    if (routeDepth(route) > routeDepth(prevRouteRef.current)) {
      pushRouteToLocation(route)
    } else {
      syncRouteToLocation(route)
    }
    prevRouteRef.current = route
  }, [route, isActive])

  // Кнопка «Назад» браузера/мыши/Electron app-command — переигрывает route из истории
  useEffect(() => {
    if (!isActive) {
      return
    }
    const handler = () => {
      const next = parseRoute(window.location.hash)
      restoringHistory.current = true
      if (next.keyVk == null) {
        focusOnReturn.current = prevRouteRef.current.keyVk
      }
      setRoute(next)
    }
    window.addEventListener('popstate', handler)
    return () => window.removeEventListener('popstate', handler)
  }, [isActive])

  const goBack = useCallback(() => {
    if (routeDepth(route) === 0) {
      return
    }
    if (editorHistoryDepth() > 0) {
      window.history.back()
      return
    }
    const next = stepBack(route)
    if (next.keyVk == null) {
      focusOnReturn.current = route.keyVk
    }
    setRoute(next)
  }, [route])

  const goToKeyboard = useCallback(() => {
    const depth = routeDepth(route)
    if (depth && editorHistoryDepth() >= depth) {
      window.history.go(-depth)
      return
    }
    focusOnReturn.current = route.keyVk
    setRoute({ keyVk: null, category: null })
  }, [route])

  const onCategoryChange = useCallback((id: string) => {
    if (id === 'all' && route.category) {
      goBack()
    } else {
      setRoute((prev) => ({ ...prev, category: id === 'all' ? null : id }))
    }
  }, [goBack, route.category])

  useLayoutEffect(() => {
    if (!isActive) {
      return
    }
    const root = editorRoot.current
    if (route.keyVk != null) {
      root?.querySelector<HTMLInputElement>('[data-editor-search]')?.focus()
    } else if (focusOnReturn.current != null) {
      const key = root?.querySelector<HTMLButtonElement>(
        '[data-editor-vk="' + focusOnReturn.current + '"]',
      )
      const fallback = root?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')
      const target = key ?? fallback
      target?.focus()
      focusOnReturn.current = null
    }
  }, [isActive, route.keyVk])

  const hasConflict = Boolean(draft?.conflicts.length)
  useEffect(() => {
    setConflictOpen(hasConflict)
  }, [hasConflict])

  const isDirty = !!draft && !same(config, draft.base)
  const doUndo = useCallback(() => update((d) => d && travel(d, 'undo')), [])
  const doRedo = useCallback(() => update((d) => d && travel(d, 'redo')), [])
  const doSave = useCallback(async () => {
    if (!config || !draft || draft.conflicts.length || !valid(config) || pending.current) { return false }
    if (!isDirty) { return true }
    const conflict = config.layouts.map((layout) => firstReservedMapping(layout.mappings, config.specialActions)).find(
      Boolean,
    )
    if (conflict) {
      toaster.error({ title: 'Сочетание занято', description: describeReservedAssignment(conflict) })
      return false
    }
    const request = { config, acknowledged: false }
    pending.current = request
    try {
      await window.electronAPI.config.save(config)
      if (!request.acknowledged) { update((d) => d && receive(d, config, config)) }
      toaster.success({ title: 'Сохранено', duration: 2000 })
      return true
    } catch {
      toaster.error({ title: 'Не удалось сохранить. Повторите попытку', duration: 3000 })
      return false
    } finally {
      pending.current = null
    }
  }, [config, draft, isDirty])

  useEffect(() =>
    window.electronAPI.on.closeRequested((request) => {
      setCloseRequest((existing) => existing ?? request)
    }), [])
  const answerClose = useCallback((allow: boolean) => {
    if (!closeRequest) {
      return
    }
    window.electronAPI.answerCloseRequest(closeRequest.id, allow)
    setCloseRequest(null)
  }, [closeRequest])
  useEffect(() => {
    if (closeRequest && !isDirty && !closeSaving && !pending.current) {
      answerClose(true)
    }
  }, [answerClose, closeRequest, isDirty, closeSaving])
  const saveForClose = async () => {
    setCloseSaving(true)
    await doSave()
    // Эффект сверит актуальный черновик после подтверждения записи.
    setCloseSaving(false)
  }

  const doReset = useCallback(() => {
    update((d) => d && initial(d.base))
    select(undefined)
    setRoute({ keyVk: null, category: null })
    toaster.create({ title: 'Сброшено к сохранённой версии', type: 'info', duration: 2000 })
  }, [])

  // Горячие клавиши — только пока страница активна
  useEffect(() => {
    if (!isActive) {
      return
    }
    const handler = (e: KeyboardEvent) => {
      if (
        closeRequest || conflictOpen || removePair || e.defaultPrevented
        || (e.target instanceof Element && e.target.closest('[role="dialog"], [role="alertdialog"]'))
      ) { return }
      const command = getEditorCommand(e)
      if (command) {
        e.preventDefault()
        if (command === 'undo') {
          doUndo()
        } else if (command === 'redo') {
          doRedo()
        } else {
          void doSave()
        }
      } else if (e.key === 'Escape') {
        goBack()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isActive, closeRequest, conflictOpen, removePair, doUndo, doRedo, doSave, goBack])

  // Flash-анимация на клавише
  const triggerFlash = useCallback((vk: number) => {
    clearTimeout(flashTimer.current)
    setFlashVk(vk)
    flashTimer.current = setTimeout(() => setFlashVk(null), 500)
  }, [])

  // Экспорт/Импорт
  const doExport = useCallback(
    (layoutIndex: number) => {
      if (!config) {
        return
      }
      const layout = config.layouts[layoutIndex]
      const data = JSON.stringify({ name: layout.name, mappings: layout.mappings }, null, 2)
      const blob = new Blob([data], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = layout.name.replace(/[^a-zA-Zа-яА-Я0-9_-]/g, '_') + '.json'
      a.click()
      URL.revokeObjectURL(a.href)
      toaster.success({ title: `Раскладка "${layout.name}" экспортирована`, duration: 2000 })
    },
    [config],
  )

  const doImport = useCallback(
    (file: File) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const raw = JSON.parse(e.target?.result as string)
          if (!validateImportData(raw)) {
            toaster.error({
              title: 'Невалидный файл',
              description: 'JSON должен содержать поля name (строка) и mappings (массив с vk, char, label)',
              duration: 5000,
            })
            return
          }
          if (!config) {
            return
          }
          const reserved = firstReservedMapping(raw.mappings, config.specialActions)
          if (reserved) {
            toaster.error({ title: 'Раскладка не импортирована', description: describeReservedAssignment(reserved) })
            return
          }
          let name = raw.name
          const existing = config.layouts.map((l) => l.name)
          let n = 1
          while (existing.includes(name)) {
            name = `${raw.name} (${++n})`
          }
          const newConfig = {
            ...config,
            layouts: [...config.layouts, { name, mappings: raw.mappings }],
          }
          setConfig(newConfig)
          select(name)
          setRoute({ keyVk: null, category: null })
          toaster.success({
            title: `Раскладка "${name}" импортирована`,
            description: `${raw.mappings.length} маппингов`,
            duration: 3000,
          })
        } catch {
          toaster.error({ title: 'Ошибка чтения файла', description: 'Файл не является валидным JSON', duration: 4000 })
        }
      }
      reader.readAsText(file)
    },
    [config, setConfig],
  )

  // Назначение символа
  const assignSymbol = useCallback(
    (char: string, name: string, slot: 'char' | 'shiftChar') => {
      if (!config || !selectedKey) {
        return
      }
      if (reservedShortcut(selectedKey.vk, slot, config.specialActions)) {
        return
      }
      const layout = config.layouts[activeLayoutIndex]
      const mappings = [...layout.mappings]
      const idx = mappings.findIndex((m) => m.vk === selectedKey.vk)

      const conflict = findSymbolConflict(layout.mappings, char, selectedKey.vk, slot)

      if (slot === 'char') {
        if (idx === -1) {
          mappings.push({ vk: selectedKey.vk, char, label: name })
        } else {
          mappings[idx] = { ...mappings[idx], char, label: name }
        }
      } else if (idx === -1 || !mappings[idx].char) {
        return
      } else {
        mappings[idx] = { ...mappings[idx], shiftChar: char, shiftLabel: name }
      }

      const layouts = config.layouts.map((l, i) => (i === activeLayoutIndex ? { ...l, mappings } : l))
      setConfig({ ...config, layouts })
      triggerFlash(selectedKey.vk)
      if (conflict) {
        toaster.create({ title: describeSymbolConflict(conflict), type: 'warning', duration: 4000 })
      }
    },
    [config, selectedKey, activeLayoutIndex, setConfig, triggerFlash],
  )

  // Drag-and-drop: назначение символа на произвольную клавишу
  const dropOnKey = useCallback(
    (vk: number, char: string, name: string, slot: 'char' | 'shiftChar') => {
      if (!config) {
        return
      }
      if (reservedShortcut(vk, slot, config.specialActions)) {
        return
      }
      const layout = config.layouts[activeLayoutIndex]
      const mappings = [...layout.mappings]
      const idx = mappings.findIndex((m) => m.vk === vk)

      const conflict = findSymbolConflict(layout.mappings, char, vk, slot)

      if (slot === 'char') {
        if (idx === -1) {
          mappings.push({ vk, char, label: name })
        } else {
          mappings[idx] = { ...mappings[idx], char, label: name }
        }
      } else if (idx === -1 || !mappings[idx].char) {
        return
      } else {
        mappings[idx] = { ...mappings[idx], shiftChar: char, shiftLabel: name }
      }

      const layouts = config.layouts.map((l, i) => (i === activeLayoutIndex ? { ...l, mappings } : l))
      setConfig({ ...config, layouts })
      triggerFlash(vk)
      if (conflict) {
        toaster.create({ title: describeSymbolConflict(conflict), type: 'warning', duration: 4000 })
      }
    },
    [config, activeLayoutIndex, setConfig, triggerFlash],
  )

  const removeMapping = useCallback(
    (slot: 'char' | 'shiftChar', confirmed = false) => {
      if (!config || !selectedKey) {
        return
      }
      const layout = config.layouts[activeLayoutIndex]
      let mappings = [...layout.mappings]
      const idx = mappings.findIndex((m) => m.vk === selectedKey.vk)
      if (idx === -1) {
        return
      }

      if (slot === 'char' && mappings[idx].shiftChar && !confirmed) {
        const { char, shiftChar } = mappings[idx]
        if (document.activeElement instanceof HTMLButtonElement) { removeTrigger.current = document.activeElement }
        setRemovePair({ layout: layout.name, vk: selectedKey.vk, char, shiftChar })
        return
      }
      if (slot === 'char') {
        mappings = mappings.filter((_, i) => i !== idx)
      } else {
        const m = { ...mappings[idx] }
        delete m.shiftChar
        delete m.shiftLabel
        mappings[idx] = m
      }

      const layouts = config.layouts.map((l, i) => (i === activeLayoutIndex ? { ...l, mappings } : l))
      setConfig({ ...config, layouts })
    },
    [config, selectedKey, activeLayoutIndex, setConfig],
  )

  return (
    <Flex ref={editorRoot} direction="column" h="full" minH="0" display={isActive ? 'flex' : 'none'}>
      {!config?.layouts[activeLayoutIndex] || !draft
        ? (
          <Flex flex="1" align="center" justify="center" color="fg.subtle">
            Загрузка...
          </Flex>
        )
        : (
          <>
            <Box px="5" pt="4" pb="3" flexShrink={0}>
              {draft.conflicts.length > 0 && (
                <Flex role="alert" align="center" gap="2" mb="2" color="fg.warning">
                  Есть конфликт раскладок. Сохранение приостановлено.
                  <Button size="xs" variant="outline" onClick={() => setConflictOpen(true)}>Сравнить</Button>
                </Flex>
              )}
              {registration && (
                <HotkeyRegistrationNotice
                  status={registration}
                  onOpenKey={(vk) => setRoute({ keyVk: vk, category: null })}
                />
              )}
              <LayoutTabs
                config={config}
                activeIndex={activeLayoutIndex}
                appliedLayout={draft.base.activeLayout}
                onSelect={(i) => {
                  select(config.layouts[i].name)
                  setRoute({ keyVk: null, category: null })
                }}
                onAdd={(name) => {
                  const newConfig = {
                    ...config,
                    layouts: [...config.layouts, { name, mappings: [] }],
                  }
                  setConfig(newConfig)
                  select(name)
                  setRoute({ keyVk: null, category: null })
                  toaster.success({ title: `Раскладка "${name}" создана`, duration: 2000 })
                }}
                onDelete={(i) => {
                  const deletedName = config.layouts[i].name
                  const layouts = config.layouts.filter((_, idx) => idx !== i)
                  const wasActiveLayoutDeleted = config.layouts[i].name === config.activeLayout
                  const newActiveLayout = wasActiveLayoutDeleted ? layouts[0].name : config.activeLayout
                  setConfig({ ...config, layouts, activeLayout: newActiveLayout })
                  if (i === activeLayoutIndex) { select(undefined) }
                  setRoute({ keyVk: null, category: null })
                  toaster.create({ title: `Раскладка "${deletedName}" удалена`, type: 'info', duration: 2000 })
                }}
                onRename={(i, name) => {
                  if (i === activeLayoutIndex) { select(name) }
                  const layouts = config.layouts.map((l, idx) => (idx === i ? { ...l, name } : l))
                  const newConfig = {
                    ...config,
                    layouts,
                    activeLayout: config.layouts[i].name === config.activeLayout ? name : config.activeLayout,
                  }
                  setConfig(newConfig)
                }}
                onMakeActive={(i) => {
                  setConfig({ ...config, activeLayout: config.layouts[i].name })
                }}
                onExport={doExport}
                onImport={doImport}
              />
            </Box>

            <Box flex="1" minH="0" overflowY="auto" px="5" pb="4">
              {selectedKey
                ? (
                  <KeyPage
                    keyDef={selectedKey}
                    reservedBase={reservedShortcut(selectedKey.vk, 'char', config.specialActions)}
                    reservedShift={reservedShortcut(selectedKey.vk, 'shiftChar', config.specialActions)}
                    mapping={config.layouts[activeLayoutIndex].mappings.find((m) => m.vk === selectedKey.vk) ?? null}
                    symbols={symbols}
                    isDirty={isDirty}
                    category={route.category}
                    onCategoryChange={onCategoryChange}
                    onAssign={assignSymbol}
                    onRemove={removeMapping}
                    onSave={doSave}
                    onBack={goToKeyboard}
                  />
                )
                : (
                  <KeyboardView
                    mappingByVk={new Map<number, KeyMapping>(
                      config.layouts[activeLayoutIndex].mappings.map((m) => [m.vk, m]),
                    )}
                    selectedVk={null}
                    flashVk={flashVk}
                    onKeyClick={(key) => setRoute({ keyVk: key.vk, category: null })}
                    onDropOnKey={dropOnKey}
                  />
                )}
            </Box>

            {removePair && (
              <Dialog.Root
                open
                role="alertdialog"
                initialFocusEl={() => cancelRemoval.current}
                finalFocusEl={() => removeTrigger.current}
                onOpenChange={(event) => {
                  if (!event.open) { setRemovePair(undefined) }
                }}
              >
                <Portal>
                  <Dialog.Backdrop />
                  <Dialog.Positioner>
                    <Dialog.Content>
                      <Dialog.Header>
                        <Dialog.Title>
                          {'Снять ' + displayChar(removePair.char) + ' и ' + displayChar(removePair.shiftChar)
                            + ' с клавиши ' + (findKeyByVk(removePair.vk)?.label || 'Пробел') + '?'}
                        </Dialog.Title>
                      </Dialog.Header>
                      <Dialog.Footer>
                        <Dialog.ActionTrigger asChild>
                          <Button ref={cancelRemoval} variant="ghost">Отмена</Button>
                        </Dialog.ActionTrigger>
                        <Button
                          colorPalette="red"
                          onClick={() => {
                            const layout = config.layouts[activeLayoutIndex]
                            const mapping = layout.mappings.find((item) => item.vk === removePair.vk)
                            if (
                              selectedKey?.vk === removePair.vk && layout.name === removePair.layout
                              && mapping?.char === removePair.char && mapping.shiftChar === removePair.shiftChar
                            ) {
                              removeMapping('char', true)
                            }
                            setRemovePair(undefined)
                          }}
                        >
                          Снять оба
                        </Button>
                      </Dialog.Footer>
                    </Dialog.Content>
                  </Dialog.Positioner>
                </Portal>
              </Dialog.Root>
            )}
            <DraftConflictDialog
              draft={draft}
              open={isActive && !closeRequest && conflictOpen && draft.conflicts.length > 0}
              onOpenChange={setConflictOpen}
              onChoose={(choice) => {
                update((current) => current && resolveConflict(current, choice))
                setConflictOpen(draft.conflicts.length > 1)
              }}
            />
            {closeRequest && isDirty && (
              <CloseDraftDialog
                request={closeRequest}
                saving={closeSaving}
                saveBlocked={hasConflict || !valid(config)}
                onCancel={() => answerClose(false)}
                onDiscard={() => answerClose(true)}
                onSave={() => void saveForClose()}
              />
            )}
            <ActionBar
              isActive={isActive}
              isDirty={isDirty}
              canSave={isDirty && !draft.conflicts.length && valid(config)}
              canUndo={!draft.conflicts.length && draft.undo.length > 0}
              canRedo={!draft.conflicts.length && draft.redo.length > 0}
              onSave={doSave}
              onReset={doReset}
              onUndo={doUndo}
              onRedo={doRedo}
            />
          </>
        )}
    </Flex>
  )
}
