'use client'

import { Box, Card, Heading, HStack, Link, Text, VStack } from '@chakra-ui/react'
import { LuDownload, LuExternalLink, LuFolderOpen, LuPlay, LuSearch } from 'react-icons/lu'

const STEPS = [
  {
    icon: LuDownload,
    title: '1. Установка приложения',
    description: 'Откройте раздел «Скачать Animatrona Desktop» и выберите файл для своей системы.',
    details: [
      'Windows: запустите .exe файл и следуйте инструкциям',
      'macOS: откройте .dmg и перетащите приложение в Applications',
      'Linux: сделайте .AppImage исполняемым и запустите',
    ],
  },
  {
    icon: LuFolderOpen,
    title: '2. Добавление аниме в библиотеку',
    description: 'При первом запуске выберите место для библиотеки и подтвердите путь.',
    details: [
      'Нажмите «Импортировать видео» в окне приветствия или откройте импорт сочетанием Ctrl + I',
      'Укажите папку с сериями и проверьте список файлов',
      'Для просмотра без импорта используйте Animatrona Player',
    ],
  },
  {
    icon: LuSearch,
    title: '3. Импорт метаданных',
    description: 'Найдите аниме на Shikimori по названию и проверьте, что выбрали нужный сезон.',
    details: [
      'Название, описание, жанры загружаются автоматически',
      'Постеры и обложки скачиваются в высоком качестве',
      'Можно редактировать метаданные вручную',
    ],
  },
  {
    icon: LuPlay,
    title: '4. Просмотр серий',
    description: 'Откройте серию в библиотеке. В плеере выберите аудиодорожку и субтитры.',
    details: [
      'Встроенный плеер с аппаратным ускорением',
      'Поддержка ASS/SSA субтитров с сохранением стилей',
      'Запоминание позиции просмотра',
    ],
  },
]

export default function QuickStartPage() {
  return (
    <VStack align="stretch" gap={8}>
      <Box>
        <Heading asChild size="xl" mb={4}>
          <h1>Быстрый старт</h1>
        </Heading>
        <Text color="gray.400" fontSize="lg">
          Начните использовать Animatrona за 4 простых шага
        </Text>
      </Box>

      {/* Шаги */}
      <VStack align="stretch" gap={6}>
        {STEPS.map((step) => {
          const StepIcon = step.icon
          return (
            <Card.Root key={step.title} className="glass" borderRadius="xl">
              <Card.Body p={6}>
                <HStack align="start" gap={4}>
                  <Box p={3} borderRadius="lg" bg="brand.500/20" color="brand.200" flexShrink={0}>
                    <StepIcon size={24} />
                  </Box>
                  <Box flex={1}>
                    <Heading asChild size="md" mb={2}>
                      <h2>{step.title}</h2>
                    </Heading>
                    <Text color="gray.300" mb={3}>
                      {step.description}
                    </Text>
                    <VStack align="start" gap={1}>
                      {step.details.map((detail) => (
                        <Text key={detail} fontSize="sm" color="gray.400">
                          • {detail}
                        </Text>
                      ))}
                    </VStack>
                  </Box>
                </HStack>
              </Card.Body>
            </Card.Root>
          )
        })}
      </VStack>

      {/* Полезные ссылки */}
      <Card.Root className="glass" borderRadius="xl">
        <Card.Body p={6}>
          <Heading asChild size="md" mb={4}>
            <h3>Полезные ссылки</h3>
          </Heading>
          <HStack gap={4} wrap="wrap">
            <Link
              href="/#downloads"
              color="brand.200"
              fontSize="sm"
              display="flex"
              alignItems="center"
              gap={1}
              _hover={{ color: 'brand.300' }}
            >
              <LuExternalLink />
              Скачать Desktop
            </Link>
            <Link
              href="https://shikimori.one"
              target="_blank"
              rel="noopener noreferrer"
              color="brand.200"
              fontSize="sm"
              display="flex"
              alignItems="center"
              gap={1}
              _hover={{ color: 'brand.300' }}
            >
              <LuExternalLink />
              Shikimori
            </Link>
          </HStack>
        </Card.Body>
      </Card.Root>
    </VStack>
  )
}
