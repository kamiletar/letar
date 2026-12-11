import { type Browser, expect, type Locator, type Page } from '@playwright/test'

interface EmailSignInTestMail {
  code: string
  verificationUrl: string
}

/** Почта хранится только в памяти процесса тестов. Потребителю доступен тот же адаптер sendEmail. */
export function createEmailSignInTestMailbox() {
  const mail = new Map<string, EmailSignInTestMail>()
  return {
    async sendEmail({ to, code, verificationUrl }: EmailSignInTestMail & { to: string }) {
      mail.set(to, { code, verificationUrl })
      return { success: true }
    },
    async take(email: string): Promise<EmailSignInTestMail> {
      await expect.poll(() => mail.has(email), { message: 'Ожидаем письмо от тестового приложения' }).toBe(true)
      const message = mail.get(email)
      mail.delete(email)
      if (!message) {
        throw new Error('Тестовое письмо уже прочитано')
      }
      return message
    },
  }
}

export interface EmailSignInBrowserFixture {
  baseURL: string
  createUser: () => Promise<string>
  takeMail: (email: string) => Promise<EmailSignInTestMail>
  openSignIn: (page: Page) => Promise<unknown>
  openApp: (page: Page) => Promise<unknown>
  requestMail: (page: Page, email: string) => Promise<void>
  submitCode: (page: Page, code: string) => Promise<void>
  confirmLink: (page: Page) => Promise<void>
  codeError: (page: Page) => Locator
  signedIn: (page: Page, email: string) => Locator
  signedOut: (page: Page) => Locator
  signOut: (page: Page) => Promise<void>
  resend: (page: Page) => Promise<void>
  /** Переводит время ожидания в браузере и сбрасывает лимит доставки для тестового адреса. */
  allowResend: (page: Page, email: string) => Promise<void>
}

/** Один контракт для автономного режима и OIDC. Вход через OIDC скрыт за адаптером приложения. */
export async function runEmailSignInBrowserContract(browser: Browser, app: EmailSignInBrowserFixture): Promise<void> {
  const shared = await browser.newContext({ baseURL: app.baseURL })
  const independent = await browser.newContext({ baseURL: app.baseURL })

  try {
    const request = await shared.newPage()
    const otherTab = await shared.newPage()
    const separate = await independent.newPage()
    await Promise.all([app.openApp(otherTab), app.openApp(separate), app.openSignIn(request)])

    const codeUser = await app.createUser()
    await app.requestMail(request, codeUser)
    const first = await app.takeMail(codeUser)
    await app.allowResend(request, codeUser)
    await app.resend(request)
    const replacement = await app.takeMail(codeUser)
    await app.submitCode(request, first.code)
    await expect(app.codeError(request)).toBeVisible()
    await app.submitCode(request, replacement.code)
    await expect(app.signedIn(otherTab, codeUser)).toBeVisible()
    await expect(app.signedOut(separate)).toBeVisible()
    await app.signOut(request)
    await expect(app.signedOut(otherTab)).toBeVisible()

    const linkUser = await app.createUser()
    await app.openSignIn(request)
    await app.requestMail(request, linkUser)
    const link = await app.takeMail(linkUser)
    const linkTab = await shared.newPage()
    await linkTab.goto(link.verificationUrl)
    await expect(app.signedOut(otherTab)).toBeVisible()
    await app.confirmLink(linkTab)
    await expect(app.signedIn(otherTab, linkUser)).toBeVisible()
    await expect(app.signedOut(separate)).toBeVisible()
    await app.signOut(linkTab)
    await expect(app.signedOut(otherTab)).toBeVisible()

    const separateUser = await app.createUser()
    await app.openSignIn(request)
    await app.requestMail(request, separateUser)
    const separateMail = await app.takeMail(separateUser)
    await separate.goto(separateMail.verificationUrl)
    await app.confirmLink(separate)
    await expect(app.signedIn(separate, separateUser)).toBeVisible()
    await expect(app.signedOut(otherTab)).toBeVisible()
  } finally {
    await Promise.all([shared.close(), independent.close()])
  }
}
