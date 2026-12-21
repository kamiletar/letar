import { Text, VStack } from '@chakra-ui/react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import type { getHistoryComparison } from '../../_lib/profile-history'

const copy = {
  ru: {
    single: 'Для сравнения нужна оценка за другой, более ранний день.',
    missing: 'Для сравнения нужны две оценки по этой шкале. Пропуск не равен нулю.',
    incompatible: 'Набор вопросов по шкале изменился. Эти оценки нельзя сравнить напрямую.',
    covered: 'Теперь ответов достаточно, чтобы показать пояснение к шкале.',
    unchanged: 'На экране осталось прежнее значение.',
    answer: 'За это время вы заменили ответ на уже учтённый вопрос.',
    revision: 'Ответ на новую редакцию вопроса заменил прежний ответ.',
    unknown: 'Число ответов то же. По этим данным нельзя установить, почему изменилась оценка.',
    same: 'Число ответов осталось прежним.',
    limit:
      'Разница показывает, как менялась оценка по накопленным ответам. По ней нельзя судить об изменениях в вашей жизни.',
    period: 'Эта шкала описывает состояние за определённый период. История доступна только вам.',
  },
  en: {
    single: 'A comparison needs a score from an earlier day.',
    missing: 'This comparison needs two scores. A missing score is different from zero.',
    incompatible: 'The set of questions for this scale changed. These scores cannot be compared directly.',
    covered: 'There are now enough answers to offer an explanation for this scale.',
    unchanged: 'The displayed score is unchanged.',
    answer: 'During this time you changed an answer to a question already counted.',
    revision: 'An answer to a revised question replaced the previous answer.',
    unknown: 'The answer count is the same. We cannot tell why the score changed from these figures alone.',
    same: 'The answer count is unchanged.',
    limit:
      'The difference reflects the score based on accumulated answers. It cannot tell you whether your life has changed.',
    period: 'This scale describes a particular period. Only you can see this history.',
  },
}

export function HistoryCaption({ comparison, labels, period }: {
  comparison: ReturnType<typeof getHistoryComparison>
  labels: { value: string; caption: string }[]
  period: boolean
}) {
  const t = useTranslations('history')
  const format = useFormatter()
  const words = copy[useLocale() === 'ru' ? 'ru' : 'en']
  const { difference, replacement, earlier, later, reason } = comparison
  const added = reason === 'compared' ? later.relevantCount - earlier.relevantCount : 0
  return (
    <VStack
      role="status"
      aria-atomic="true"
      align="stretch"
      gap={2}
      maxW="64ch"
      mt={4}
      fontVariantNumeric="tabular-nums"
    >
      {labels.map(({ value, caption }) => <Text key={value} fontSize="sm">{caption}</Text>)}
      {reason === 'compared'
        ? (
          <>
            <Text color="brand.fg" fontSize="lg" fontWeight="semibold">
              {t('difference')} {t('points', { value: format.number(difference, { signDisplay: 'exceptZero' }) })}
            </Text>
            {difference === 0 && <Text>{words.unchanged}</Text>}
            {replacement && <Text>{words[replacement]}</Text>}
            {added > 0
              ? <Text>{t('added', { count: added })}</Text>
              : (
                <>
                  <Text>{replacement || difference === 0 ? words.same : words.unknown}</Text>
                  {difference !== 0 && <Text color="fg.muted" fontSize="sm">{words.limit}</Text>}
                </>
              )}
          </>
        )
        : <Text>{words[reason]}</Text>}
      {period && <Text color="fg.muted" fontSize="sm">{words.period}</Text>}
    </VStack>
  )
}
