import { Box, Container, Heading, Link as ChakraLink, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getPublicPageMetadata } from '../_lib/public-page-metadata'

type Props = { params: Promise<{ locale: string }> }

const PRIVACY_EMAIL = 'privacy@letar.best'
/** Реестровый номер оператора ПДн (РКН). ФИО/ИНН в публичном репо не дублируются. */
const RKN_REGISTRY_NUMBER = '77-26-555440'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'privacy' })
  return getPublicPageMetadata('/privacy', locale, t('title'), t('description'))
}

/** Секция политики: заголовок + абзацы (могут содержать ReactNode для ссылок). */
interface Section {
  title: string
  body: React.ReactNode[]
}

function buildSections(isRu: boolean): Section[] {
  const emailLink = (
    <ChakraLink key="email" href={`mailto:${PRIVACY_EMAIL}`} color="brand.fg" textDecoration="underline">
      {PRIVACY_EMAIL}
    </ChakraLink>
  )

  if (isRu) {
    return [
      {
        title: '1. Оператор',
        body: [
          <>
            Оператором персональных данных является индивидуальный предприниматель, зарегистрированный в Реестре
            операторов, осуществляющих обработку персональных данных (регистрационный номер записи {RKN_REGISTRY_NUMBER}
            ). Запросы по обработке данных — на {emailLink}.
          </>,
        ],
      },
      {
        title: '2. Какие данные обрабатываются и зачем',
        body: [
          'В «Контактах» после принятия личной ссылки оба участника видят имена и текущие баллы друг друга по доступным шкалам, включая состояния и триады. Ответы основного теста остаются личными. Выбранная тема разбора хранится в вашем браузере отдельно для каждого контакта. В истории прежних сравнений могут храниться опубликованные ответы, предпочтения, догадки, договорённости и отклики. При удалении контакта все принятые обмены этой пары и их история удаляются у обоих. Сохранённые ранее копии остаются у получателей.',
          'Ссылка действует 30 дней с момента создания. Её может принять один человек. После принятия обмен действует до удаления контакта либо, если отправитель выбрал временный доступ, до истечения этих 30 дней. Повторное приглашение при действующем доступе сохраняет прежний срок. У прежних временных сравнений срок остаётся прежним. В старом рабочем отчёте баллы видны при взаимном разрешении или действующем обмене профилями. Баллы вычисляются при открытии. Просроченные записи удаляются при следующем открытии списка контактов.',
          'Для зарегистрированных пользователей: фамилия, имя, отчество и адрес электронной почты (регистрация и ведение аккаунта); результаты психологического самотестирования (профиль выраженности личностных черт); самооценка настроения на момент прохождения; заметки специалиста-психолога о клиенте (вносятся с согласия клиента). Цель — расчёт и отображение результатов, ведение их динамики и предоставление функционала кабинета психолога.',
          'Для специалистов, оставивших заявку на странице «Для психологов»: имя и адрес электронной почты. Цель — связь по вопросам подключения кабинета психолога.',
          'Обезличенные технические сведения могут собираться метрическими программами для улучшения сервиса.',
        ],
      },
      {
        title: '3. Правовое основание',
        body: [
          'Обработка осуществляется с согласия субъекта персональных данных (ст. 6 ч. 1 п. 1 Федерального закона № 152-ФЗ «О персональных данных»). Согласие даётся перед прохождением теста и может быть отозвано.',
        ],
      },
      {
        title: '4. Гостевой режим',
        body: [
          'Тест можно пройти без регистрации. В этом режиме результаты сохраняются только в хранилище вашего браузера и не передаются на сервер оператора до тех пор, пока вы не войдёте в аккаунт, чтобы сохранить завершённый результат. До этого момента такие данные не являются обработкой персональных данных оператором.',
        ],
      },
      {
        title: '5. Срок хранения',
        body: [
          'Данные хранятся до достижения цели обработки либо до отзыва согласия / запроса на удаление. После этого данные удаляются или обезличиваются.',
        ],
      },
      {
        title: '6. Хранение и защита',
        body: [
          'Данные хранятся на серверах, расположенных на территории Российской Федерации (ст. 18 ч. 5 152-ФЗ). Трансграничная передача не осуществляется. Применяются организационные и технические меры защиты от несанкционированного доступа.',
        ],
      },
      {
        title: '7. Ваши права',
        body: [
          'В соответствии со ст. 14–17 152-ФЗ вы вправе: получить сведения об обработке своих данных, потребовать их уточнения, блокирования или удаления, а также отозвать согласие. Удалить результаты тестирования можно самостоятельно в настройках аккаунта либо направив запрос на ',
          emailLink,
          '.',
        ].filter(Boolean),
      },
    ]
  }

  return [
    {
      title: '1. Operator',
      body: [
        <>
          The personal data operator is a sole proprietor registered in the Register of personal data operators
          (registry entry number {RKN_REGISTRY_NUMBER}). Data-related requests: {emailLink}.
        </>,
      ],
    },
    {
      title: '2. What data is processed and why',
      body: [
        'Once a personal link is accepted in Contacts, both people see each other’s names and current scores on the available scales, including states and triads. Main test answers stay private. Your browser remembers your choice of topic separately for each contact. Earlier comparisons may contain shared answers, preferences, guesses, agreements and feedback. Removing a contact deletes all accepted exchanges and their history for both people. Previously saved copies remain with their recipients.',
        'A link can be accepted by one person within 30 days of creation. Sharing continues until either person removes the contact or, if the sender chose temporary access, until the end of those 30 days. A repeat invitation preserves the existing access period. Previous temporary comparisons keep their original expiry dates. Earlier work reports show scores with mutual permission or an active profile exchange. Scores are calculated when the report opens. Expired records are deleted the next time the contact list is opened.',
        'For registered users: full name and email address (registration and account management); psychological self-test results (personality trait profile); mood self-assessment at the time of testing; psychologist notes about a client (added with the client’s consent). Purpose — computing and displaying results, tracking their dynamics, and providing the psychologist cabinet.',
        'For professionals who submit a request on the "For Clinicians" page: name and email address. Purpose — contacting them about setting up the psychologist cabinet.',
        'Anonymized technical data may be collected by analytics tools to improve the service.',
      ],
    },
    {
      title: '3. Legal basis',
      body: [
        'Processing is carried out with the data subject’s consent (Art. 6 §1(1) of Federal Law No. 152-FZ on Personal Data). Consent is given before taking the test and may be withdrawn.',
      ],
    },
    {
      title: '4. Guest mode',
      body: [
        'The test can be taken without registration. In this mode results are stored only in your browser’s storage and are not sent to the operator’s server until you sign in to save the completed result. Until then, such data is not personal data processing by the operator.',
      ],
    },
    {
      title: '5. Retention period',
      body: [
        'Data is retained until the processing purpose is achieved or until consent is withdrawn / a deletion request is made, after which it is deleted or anonymized.',
      ],
    },
    {
      title: '6. Storage and protection',
      body: [
        'Data is stored on servers located in the Russian Federation (Art. 18 §5 of 152-FZ). No cross-border transfer is performed. Organizational and technical measures protect against unauthorized access.',
      ],
    },
    {
      title: '7. Your rights',
      body: [
        'Under Art. 14–17 of 152-FZ you may: obtain information about the processing of your data, request its correction, blocking or deletion, and withdraw consent. You can delete your test results yourself in account settings or by sending a request to ',
        emailLink,
        '.',
      ].filter(Boolean),
    },
  ]
}

export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params
  setRequestLocale(locale)
  const isRu = locale === 'ru'
  const t = await getTranslations({ locale, namespace: 'privacy' })
  // Текст самой политики — юридический документ, живёт в коде страницы, а не в messages
  const sections = buildSections(isRu)

  return (
    <Container asChild maxW="3xl" py={12}>
      <main>
        <VStack gap={6} align="stretch">
          <Heading asChild size="xl">
            <h1>{t('title')}</h1>
          </Heading>

          {sections.map((section) => (
            <Box key={section.title}>
              <Heading size="md" mb={2}>
                {section.title}
              </Heading>
              <VStack gap={2} align="stretch">
                {section.body.map((paragraph, i) => (
                  <Text key={i} color="fg.muted" fontSize="sm">
                    {paragraph}
                  </Text>
                ))}
              </VStack>
            </Box>
          ))}

          {/* Обязательный дисклеймер для псевдомедицинской тематики */}
          <Box mt={4} p={4} borderRadius="lg" borderWidth="1px" borderColor="border" bg="bg.subtle">
            <Text fontSize="sm" fontWeight="semibold">
              {t('notMedical')}
            </Text>
          </Box>
        </VStack>
      </main>
    </Container>
  )
}
