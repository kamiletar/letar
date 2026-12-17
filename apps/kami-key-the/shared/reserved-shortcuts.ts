import type { KeyMapping, SpecialAction } from '../src/types'

export const MOD_ALTGR = 0x0001 | 0x0002
export const MOD_SHIFT = 0x0004
export const VK_OEM_3 = 0xc0

export type MappingSlot = 'char' | 'shiftChar'

export function reservedShortcut(vk: number, slot: MappingSlot, actions: readonly SpecialAction[]): string | undefined {
  if (vk === VK_OEM_3) {
    return slot === 'char' ? 'Следующая раскладка' : 'Открыть редактор'
  }
  const modifiers = slot === 'char' ? MOD_ALTGR : MOD_ALTGR | MOD_SHIFT
  const action = actions.find((item) => item.vk === vk && item.modifiers === modifiers)
  if (action?.action === 'clear-line') {
    return 'Очистка строки'
  }
  return action?.label
}

export function firstReservedMapping(mappings: KeyMapping[], actions: readonly SpecialAction[]) {
  for (const mapping of mappings) {
    for (const slot of ['char', 'shiftChar'] as const) {
      if (!mapping[slot]) {
        continue
      }
      const reason = reservedShortcut(mapping.vk, slot, actions)
      if (reason) {
        return { slot, vk: mapping.vk, reason }
      }
    }
  }
}
