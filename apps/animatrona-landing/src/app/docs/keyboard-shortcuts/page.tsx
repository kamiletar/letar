import { Box, Card, Heading, HStack, Kbd, Table, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Горячие клавиши',
  description: 'Список горячих клавиш Animatrona для управления воспроизведением и навигации',
}

interface Shortcut {
  keys: string[]
  description: string
}

const PLAYBACK_SHORTCUTS: Shortcut[] = [
  { keys: ['Space'], description: 'Пауза / Воспроизведение' },
  { keys: ['F'], description: 'Полноэкранный режим' },
  { keys: ['Esc'], description: 'Выход из полноэкранного режима' },
  { keys: ['←'], description: 'Перемотка на 5 секунд назад' },
  { keys: ['→'], description: 'Перемотка на 5 секунд вперёд' },
  { keys: ['↑'], description: 'Увеличить громкость' },
  { keys: ['↓'], description: 'Уменьшить громкость' },
  { keys: ['N'], description: 'Следующая серия' },
  { keys: ['P'], description: 'Предыдущая серия' },
  { keys: ['M'], description: 'Выключить/включить звук' },
]

const NAVIGATION_SHORTCUTS: Shortcut[] = [
  { keys: ['1'], description: 'Открыть библиотеку' },
  { keys: ['2'], description: 'Открыть плеер' },
  { keys: ['3'], description: 'Сравнить профили кодирования' },
  { keys: ['4'], description: 'Открыть настройки' },
]

const ACTIONS: Shortcut[] = [
  { keys: ['Ctrl', 'K'], description: 'Быстрый поиск' },
  { keys: ['Ctrl', 'I'], description: 'Импорт видео' },
  { keys: ['Ctrl', '/'], description: 'Показать горячие клавиши' },
  { keys: ['Esc'], description: 'Закрыть окно подсказок' },
]

function ShortcutTable({ shortcuts }: { shortcuts: Shortcut[] }) {
  return (
    <Table.Root
      tableLayout="fixed"
      css={{ '& td, & th': { px: { base: 2, md: 4 }, overflowWrap: 'anywhere', whiteSpace: 'normal' } }}
      variant="outline"
      borderRadius="lg"
      overflow="hidden"
    >
      <Table.Header>
        <Table.Row bg="gray.900">
          <Table.ColumnHeader color="gray.300" w={{ base: '40%', lg: '180px' }}>
            Клавиши
          </Table.ColumnHeader>
          <Table.ColumnHeader color="gray.300">Действие</Table.ColumnHeader>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {shortcuts.map((shortcut) => (
          <Table.Row key={shortcut.description} _hover={{ bg: 'gray.900/50' }}>
            <Table.Cell>
              <HStack gap={1} wrap="wrap">
                {shortcut.keys.map((key, index) => (
                  <HStack key={key} gap={1}>
                    {index > 0 && <Text color="gray.400">+</Text>}
                    <Kbd
                      bg="gray.800"
                      borderColor="gray.700"
                      color="gray.200"
                      px={2}
                      py={1}
                      borderRadius="md"
                      fontSize="sm"
                    >
                      {key}
                    </Kbd>
                  </HStack>
                ))}
              </HStack>
            </Table.Cell>
            <Table.Cell color="gray.300">{shortcut.description}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  )
}

export default function KeyboardShortcutsPage() {
  return (
    <VStack align="stretch" gap={8}>
      <Box>
        <Heading asChild size="xl" mb={4}>
          <h1>Горячие клавиши</h1>
        </Heading>
        <Text color="gray.400" fontSize="lg">
          Сочетания для Desktop работают, когда курсор находится за пределами поля ввода.
        </Text>
      </Box>

      {/* Воспроизведение */}
      <Card.Root className="glass" borderRadius="xl">
        <Card.Body p={{ base: 3, md: 6 }}>
          <Heading asChild size="md" mb={4}>
            <h2>В плеере</h2>
          </Heading>
          <ShortcutTable shortcuts={PLAYBACK_SHORTCUTS} />
        </Card.Body>
      </Card.Root>

      {/* Навигация */}
      <Card.Root className="glass" borderRadius="xl">
        <Card.Body p={{ base: 3, md: 6 }}>
          <Heading asChild size="md" mb={4}>
            <h2>Навигация</h2>
          </Heading>
          <ShortcutTable shortcuts={NAVIGATION_SHORTCUTS} />
        </Card.Body>
      </Card.Root>

      {/* Кодирование */}
      <Card.Root className="glass" borderRadius="xl">
        <Card.Body p={{ base: 3, md: 6 }}>
          <Heading asChild size="md" mb={4}>
            <h2>Действия</h2>
          </Heading>
          <ShortcutTable shortcuts={ACTIONS} />
        </Card.Body>
      </Card.Root>

      {/* Подсказка */}
      <Box p={4} bg="brand.500/10" borderRadius="lg" borderLeft="4px solid" borderColor="brand.500">
        <Text fontSize="sm" color="gray.300">
          На macOS используйте <Kbd bg="gray.700" color="white">Cmd</Kbd> вместо{' '}
          <Kbd bg="gray.700" color="white">Ctrl</Kbd>.
        </Text>
      </Box>
    </VStack>
  )
}
