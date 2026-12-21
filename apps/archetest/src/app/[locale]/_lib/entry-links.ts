import { getPathname } from '@/i18n/navigation'
import { useLocale, useTranslations } from 'next-intl'
import {
  LuBookOpen,
  LuBriefcaseMedical,
  LuClipboardList,
  LuGraduationCap,
  LuHistory,
  LuNotebookText,
  LuScanEye,
  LuSettings,
  LuUser,
} from 'react-icons/lu'

export const PUBLIC_ENTRY_LINKS = [
  { href: '/test', label: 'test', icon: LuClipboardList },
  { href: '/guide', label: 'guide', icon: LuNotebookText },
  { href: '/example', label: 'example', icon: LuScanEye },
  { href: '/methodology', label: 'methodology', icon: LuBookOpen },
  { href: '/for-professionals', label: 'forProfessionals', icon: LuGraduationCap },
] as const

export function usePersonalEntryLinks(includeCabinet: boolean) {
  const locale = useLocale()
  const t = useTranslations('nav')
  const links = [
    { value: 'profile', href: '/profile', icon: LuUser },
    { value: 'history', href: '/history', icon: LuHistory },
    { value: 'settings', href: '/settings', icon: LuSettings },
    ...(includeCabinet ? [{ value: 'cabinet', href: '/cabinet', icon: LuBriefcaseMedical } as const] : []),
  ] as const
  return links.map((item) => ({
    ...item,
    href: getPathname({ href: item.href, locale }),
    label: t(item.value),
  }))
}
