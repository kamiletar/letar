import { Box, Button, Flex, Text } from '@chakra-ui/react'
import type { HotkeyRegistrationStatus } from '../../../shared/ipc-types'
import { MOD_ALTGR } from '../../../shared/reserved-shortcuts'
import { findKeyByVk } from './keyboard-data'

interface HotkeyRegistrationNoticeProps {
  status: HotkeyRegistrationStatus
  onOpenKey: (vk: number) => void
}

export function HotkeyRegistrationNotice({ status, onOpenKey }: HotkeyRegistrationNoticeProps) {
  if (!status.enabled) {
    return <Text mb="2" color="fg.muted" fontSize="sm">Перехват выключен</Text>
  }
  if (!status.issues.length) {
    return null
  }
  return (
    <Box mb="2" maxH="22vh" overflowY="auto" color="fg.warning" fontSize="sm" role="status">
      {status.issues.map(({ vk, modifiers, command, reason }) => {
        const key = findKeyByVk(vk)
        const modifier = modifiers === MOD_ALTGR ? 'AltGr' : 'AltGr + Shift'
        const name = command ?? modifier + ' + ' + (key?.label || 'VK ' + vk.toString(16).toUpperCase())
        return (
          <Flex key={vk + ':' + modifiers + ':' + (command ?? '')} align="center" gap="2" wrap="wrap">
            <Text>Не работает {name} — {reason}</Text>
            {key && !command && (
              <Button size="xs" variant="outline" onClick={() => onOpenKey(vk)}>
                Открыть {key.label || 'клавишу'}
              </Button>
            )}
          </Flex>
        )
      })}
    </Box>
  )
}
