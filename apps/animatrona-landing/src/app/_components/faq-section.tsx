'use client'

import { Accordion, Box, Container, Heading, Span, Text, VStack } from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { LuCircleHelp } from 'react-icons/lu'

interface FaqItem {
  value: string
  question: string
  answer: string
}

const FAQ_ITEMS: FaqItem[] = [
  {
    value: 'player',
    question: 'Чем Player отличается от Desktop?',
    answer:
      'Player открывает серии прямо из папки. В Desktop можно собрать каталог с постерами, настроить кодирование и открыть домашнюю библиотеку на других устройствах.',
  },
  {
    value: 'phone',
    question: 'Какое приложение выбрать для Android?',
    answer:
      'Для серий в памяти телефона подойдёт Player. Для просмотра из библиотеки Desktop или каталога Tracker нужен Mobile. Обе версии для Android проходят тестирование.',
  },
  {
    value: 'gpu-required',
    question: 'Нужна ли видеокарта NVIDIA?',
    answer:
      'Для просмотра серий она не нужна. При кодировании в Desktop можно использовать процессор или ускорить обработку на совместимой видеокарте.',
  },
  {
    value: 'formats',
    question: 'Какие файлы можно добавить в Desktop?',
    answer:
      'Desktop принимает видео в контейнерах MKV, MP4, AVI и MOV. При импорте проверьте список звуковых дорожек и субтитров.',
  },
  {
    value: 'metadata',
    question: 'Откуда берутся обложки и описания?',
    answer: 'Desktop ищет аниме на Shikimori по названию или идентификатору. Для поиска нужен интернет.',
  },
  {
    value: 'free',
    question: 'Сколько стоит Desktop?',
    answer: 'Desktop можно скачать бесплатно. Исходный код опубликован на GitHub под лицензией MIT.',
  },
  {
    value: 'vmaf',
    question: 'Что такое VMAF?',
    answer:
      'VMAF оценивает, насколько сжатое видео похоже на оригинал. Desktop использует эту оценку для подбора параметров кодирования.',
  },
]

// Motion компоненты
const MotionBox = motion.create(Box)
const MotionVStack = motion.create(VStack)

export function FaqSection() {
  return (
    <Box asChild id="faq" py={{ base: 16, md: 24 }}>
      <section>
        <Container maxW="container.md">
          <VStack gap={12}>
            {/* Заголовок */}
            <MotionVStack
              gap={4}
              textAlign="center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <Heading asChild size={{ base: '2xl', md: '3xl' }}>
                <h2>Часто задаваемые вопросы</h2>
              </Heading>
              <Text color="gray.400" fontSize="lg">
                Ответы на популярные вопросы о приложении
              </Text>
            </MotionVStack>

            {/* FAQ Accordion */}
            <MotionBox
              w="full"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Accordion.Root collapsible variant="enclosed" spaceY={3}>
                {FAQ_ITEMS.map((item) => (
                  <Accordion.Item
                    key={item.value}
                    value={item.value}
                    className="glass"
                    borderRadius="xl"
                    borderWidth="1px"
                    borderColor="gray.800"
                    overflow="hidden"
                    _open={{
                      borderColor: 'brand.500/30',
                    }}
                  >
                    <Accordion.ItemTrigger px={5} py={4} _hover={{ bg: 'gray.900/50' }}>
                      <LuCircleHelp color="var(--chakra-colors-brand-400)" size={20} style={{ marginRight: '12px' }} />
                      <Span flex="1" fontWeight="medium" color="white" textAlign="left">
                        {item.question}
                      </Span>
                      <Accordion.ItemIndicator color="gray.400" />
                    </Accordion.ItemTrigger>
                    <Accordion.ItemContent>
                      <Accordion.ItemBody px={5} pb={5} pt={0}>
                        <Text color="gray.400" lineHeight="tall">
                          {item.answer}
                        </Text>
                      </Accordion.ItemBody>
                    </Accordion.ItemContent>
                  </Accordion.Item>
                ))}
              </Accordion.Root>
            </MotionBox>
          </VStack>
        </Container>
      </section>
    </Box>
  )
}
