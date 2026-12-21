import type { GuideScope } from './guide-edits'

const guestPrefix = 'archetest:guide-guest:v1:'
export function guestGuideKey(scope: GuideScope) {
  return guestPrefix + [scope.locale, scope.source, scope.audience].join('/')
}

/** После входа прежний гостевой текст не возвращается ни в одной редакции этой вкладки. */
export function clearGuestGuide() {
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith(guestPrefix)) { sessionStorage.removeItem(key) }
    }
  } catch { /* Хранилище вкладки может быть выключено. */ }
}
