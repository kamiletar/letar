import { Box, Card, Heading, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Профили кодирования',
  description: 'Как выбрать кодек, проверить качество и сравнить настройки кодирования в Animatrona Desktop.',
}

const options = [
  [
    'AV1',
    'Для архива',
    'Сначала проверьте, что ваши устройства смогут воспроизвести AV1. Если аппаратное кодирование недоступно, тест на процессоре поможет оценить время обработки.',
  ],
  [
    'HEVC',
    'Для телевизора с поддержкой HEVC',
    'Проверьте на телевизоре короткий фрагмент с теми же дорожками и субтитрами, которые хотите оставить в коллекции.',
  ],
  [
    'H.264',
    'Для старых устройств',
    'Попробуйте этот вариант, если устройство не воспроизводит AV1 или HEVC. Сравните размер файла с оригиналом.',
  ],
  [
    'COPY',
    'Без повторного сжатия видео',
    'Выберите копирование, если исходное видео уже подходит для просмотра. В этом режиме видеодорожка переносится без перекодирования.',
  ],
]

export default function EncodingProfilesPage() {
  return (
    <VStack align="stretch" gap={6}>
      <Box>
        <Heading asChild size="xl" mb={4}>
          <h1>Профили кодирования</h1>
        </Heading>
        <Text color="gray.300" fontSize="lg">
          Профиль хранит настройки видео. Начните с устройства, на котором будете смотреть аниме, и проверьте один
          фрагмент перед обработкой всего сезона.
        </Text>
      </Box>
      <Heading asChild size="lg">
        <h2>Как выбрать кодек</h2>
      </Heading>
      {options.map(([codec, title, description]) => (
        <Card.Root className="glass" key={codec} borderRadius="xl">
          <Card.Body p={{ base: 4, md: 6 }} gap={2}>
            <Text color="purple.200" fontWeight="bold">{codec}</Text>
            <Heading size="md" asChild>
              <h3>{title}</h3>
            </Heading>
            <Text color="gray.300" lineHeight="tall">{description}</Text>
          </Card.Body>
        </Card.Root>
      ))}
      <Heading asChild size="lg">
        <h2>Как сравнить настройки</h2>
      </Heading>
      <Text color="gray.300">
        В Desktop нажмите 3, чтобы открыть тест профилей. Для сравнения выберите одну и ту же сцену. Подойдёт эпизод с
        быстрым движением и тёмными участками.
      </Text>
      <Text color="gray.300">
        Сравните время обработки, размер файла и детализацию. Если на градиентах появились полосы или пропали мелкие
        линии, увеличьте качество и повторите тест.
      </Text>
    </VStack>
  )
}
