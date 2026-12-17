/**
 * Карточка одного слота назначения (AltGr или AltGr+Shift) на странице клавиши
 */

import { Box, chakra, Flex, IconButton, Text } from '@chakra-ui/react'
import { LuX } from 'react-icons/lu'
import { displayChar, toUnicode } from './keyboard-data'
import { symbolActionName } from './symbol-action-name'

interface KeySlotCardProps {
  title: string
  pairedChar?: string
  hintId?: string
  reservedReason?: string
  accent: 'brand' | 'accent'
  char: string | undefined
  label: string | undefined
  catalogName?: string
  emptyHint: string
  onRemove: () => void
}

export function KeySlotCard(
  { title, pairedChar, hintId, reservedReason, accent, char, label, catalogName, emptyHint, onRemove }:
    KeySlotCardProps,
) {
  const code = char ? toUnicode(char) : undefined
  const caption = code && label?.trim().toUpperCase() === code ? catalogName : label || catalogName
  const showCode = code && !caption?.toUpperCase().includes(code)
  const fgToken = `${accent}.fg`

  return (
    <Box bg="bg.panel" borderWidth="1px" borderColor="border" rounded="l3" p="3">
      <Flex align="center" justify="space-between" mb="2">
        <Text fontSize="xs" fontWeight="600" textTransform="uppercase" letterSpacing="0.05em" color="fg.subtle">
          {title}
        </Text>
        {char && (
          <IconButton
            aria-label={'Снять ' + symbolActionName(char) + (pairedChar ? ' и ' + symbolActionName(pairedChar) : '')
              + ' с ' + title}
            size="xs"
            variant="ghost"
            color="fg.muted"
            onClick={onRemove}
          >
            <LuX size={14} />
          </IconButton>
        )}
      </Flex>

      {reservedReason && <Text id={hintId} fontSize="sm" mb="2" color="fg.muted">{reservedReason}</Text>}
      {char
        ? (
          <Flex align="center" gap="3">
            <chakra.span fontSize="4xl" w="48px" textAlign="center" color={fgToken}>
              {displayChar(char)}
            </chakra.span>
            <Box>
              {caption && <Text fontSize="sm" color="fg">{caption}</Text>}
              {showCode && <Text fontSize="xs" color="fg.subtle" fontFamily="mono">{code}</Text>}
            </Box>
          </Flex>
        )
        : (
          !reservedReason && (
            <Text id={hintId} color="fg.subtle" fontSize="sm" fontStyle="italic">
              {emptyHint}
            </Text>
          )
        )}
    </Box>
  )
}
