import { Footer } from '@/app/_components/footer'
import { Navbar } from '@/app/_components/navbar'
import { Container, Heading, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Политика конфиденциальности',
  robots: { index: true, follow: true },
}

/**
 * Минимальная политика конфиденциальности.
 *
 * Animatrona — некоммерческая витрина desktop-приложения без форм сбора ПДн
 * и без аккаунтов. Единственный источник cookie — аналитика Umami, которая
 * включается только после согласия пользователя (см. CookieBanner в layout.tsx).
 */
export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Container maxW="3xl" py={24}>
          <VStack gap={6} align="stretch">
            <Heading asChild size="xl">
              <h1>Политика конфиденциальности</h1>
            </Heading>
            <Text color="fg.muted" fontSize="sm">
              Действует с 2026 года
            </Text>

            <Text>
              Сайт Animatrona — некоммерческая витрина приложений для просмотра аниме. Мы не запрашиваем имя, email,
              телефон или другие персональные данные — на сайте нет форм регистрации, подписки или обратной связи.
            </Text>

            <Heading size="md">Какие cookie мы используем</Heading>
            <Text>
              Сайт использует Umami — приватность-ориентированную веб-аналитику без постоянных идентификаторов и
              рекламных cookie. Она собирает обезличенную статистику посещений (страницы, устройство, страна) и
              загружается только после вашего согласия в баннере cookie. Отозвать согласие можно в любой момент через
              кнопку «Настройки cookie» в подвале сайта.
            </Text>

            <Heading size="md">Обработка персональных данных</Heading>
            <Text>
              Сайт не хранит персональные данные в базе данных и не передаёт их третьим лицам, кроме анонимной
              статистики аналитики.
            </Text>

            <Heading size="md">Контакты</Heading>
            <Text>
              По вопросам обработки данных пишите на{' '}
              <Text asChild fontWeight="medium">
                <span>privacy@letar.best</span>
              </Text>
              .
            </Text>
          </VStack>
        </Container>
        <Footer />
      </main>
    </>
  )
}
