import { connectedClient, textOf } from '@letar/mcp-test-kit'
import { execFileSync } from 'node:child_process'
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { expect, it } from 'vitest'

import { createFormMcpServer } from './index.js'

const docsPath = fileURLToPath(new URL('../../forms/docs', import.meta.url))
function runNpm(command: 'install --no-audit --no-fund' | 'run typecheck' | 'run bundle', cwd: string) {
  const options = { cwd, stdio: 'inherit' as const }
  if (process.platform === 'win32') {
    execFileSync(process.env['ComSpec'] ?? 'cmd.exe', ['/d', '/c', `npm.cmd ${command}`], options)
  } else {
    execFileSync('npm', command.split(' '), options)
  }
}

function tarball(env: string): string | undefined {
  const file = process.env[env]
  return file ? 'file:' + resolve(file) : undefined
}

const forms = tarball('FORM_MCP_FORMS_PACKAGE') ?? '3.1.1'
const formsCore = tarball('FORM_MCP_FORMS_CORE_PACKAGE')
const formsReact = tarball('FORM_MCP_FORMS_REACT_PACKAGE')

it.skipIf(process.env['FORM_MCP_NPM_SMOKE'] !== '1')(
  'компилирует ответ generate_form в чистом npm-проекте и отправляет значения в браузере',
  async () => {
    const tempRoot = await realpath(tmpdir())
    const consumer = await mkdtemp(join(tempRoot, 'form-mcp-npm-'))
    const { client, server } = await connectedClient(() => createFormMcpServer({ docsPath }))
    try {
      const fixtureCases = {
        MyForm: {
          fields: [{ name: 'email', type: 'String', label: 'Email' }],
        },
        ContactForm: {
          fields: [{ name: 'email', type: 'String', label: 'Email', required: true, validation: 'email()' }],
        },
        DraftForm: {
          withSchema: false,
          fields: [{ name: 'draft', type: 'Textarea', label: 'Draft' }],
        },
        SupportedFieldsForm: {
          fields: [
            { name: 'text', type: 'String', label: 'Текст "в кавычках" & <разметка>' },
            { name: 'message', type: 'Textarea', label: 'Сообщение' },
            { name: 'password', type: 'Password', label: 'Пароль' },
            { name: 'phone', type: 'Phone', label: 'Телефон' },
            { name: 'total', type: 'Number', label: 'Сумма', required: true, validation: 'min(0)' },
            { name: 'quantity', type: 'NumberInput', label: 'Количество' },
            { name: 'date', type: 'Date', label: 'Дата', validation: 'min(new Date("2020-01-01"))' },
            { name: 'agree', type: 'Checkbox', label: 'Согласие', required: true },
            { name: 'enabled', type: 'Switch', label: 'Включено' },
            { name: 'category', type: 'Select', label: 'Категория' },
            {
              name: 'city',
              type: 'Combobox',
              label: 'Город',
              options: [{ value: 'kazan', label: 'Казань' }],
            },
          ],
        },
      }

      for (const [formName, args] of Object.entries(fixtureCases)) {
        const input = formName === 'MyForm' ? args : { formName, ...args }
        const result = await client.callTool({ name: 'generate_form', arguments: input })
        const code = textOf(result)
        expect(result.isError, code).toBeFalsy()
        await writeFile(join(consumer, `${formName}.tsx`), code)
      }

      const upload = await client.callTool({
        name: 'get_field_example',
        arguments: { fieldType: 'FileUpload', variant: 'in-form' },
      })
      expect(upload.isError).toBeFalsy()
      await writeFile(join(consumer, 'Upload.tsx'), textOf(upload))
      for (const pattern of ['crud-create', 'crud-edit']) {
        const crud = await client.callTool({ name: 'get_form_pattern', arguments: { pattern } })
        const example = textOf(crud).split('```tsx\n')[1]?.split('```')[0]
        expect(example).toBeTruthy()
        await writeFile(join(consumer, pattern + '.tsx'), example ?? '')
      }

      await Promise.all([
        writeFile(
          join(consumer, 'package.json'),
          JSON.stringify({
            private: true,
            scripts: {
              typecheck: 'tsc',
              bundle: 'esbuild main.tsx --bundle --outfile=bundle.js --jsx=automatic --minify',
            },
            dependencies: {
              '@chakra-ui/react': '^3',
              '@emotion/react': '^11',
              '@letar/forms': forms,
              ...(formsCore ? { '@letar/forms-core': formsCore } : {}),
              ...(formsReact ? { '@letar/forms-react': formsReact } : {}),
              '@tanstack/react-form': '^1',
              'framer-motion': '^12',
              react: '^19',
              'react-dom': '^19',
              'react-icons': '^5',
              zod: '^4',
            },
            overrides: {
              ...(formsCore ? { '@letar/forms-core': '$@letar/forms-core' } : {}),
              ...(formsReact ? { '@letar/forms-react': '$@letar/forms-react' } : {}),
            },
            devDependencies: {
              '@types/react': '^19',
              '@types/react-dom': '^19',
              esbuild: '^0.28',
              typescript: '~5.9.3',
            },
          }),
        ),
        writeFile(
          join(consumer, 'tsconfig.json'),
          JSON.stringify({
            compilerOptions: {
              jsx: 'react-jsx',
              module: 'ESNext',
              moduleResolution: 'Bundler',
              noEmit: true,
              skipLibCheck: true,
              strict: true,
              target: 'ES2022',
            },
            include: ['*.tsx'],
          }),
        ),
        writeFile(
          join(consumer, 'index.html'),
          '<!doctype html><meta charset="utf-8"><div id="root"></div>'
            + '<script src="./bundle.js"></script>',
        ),
        writeFile(
          join(consumer, 'main.tsx'),
          `
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MyForm } from './MyForm'
import { ContactForm } from './ContactForm'
import { DraftForm } from './DraftForm'

function App() {
  const [submitted, setSubmitted] = useState('')
  return (
    <ChakraProvider value={defaultSystem}>
      <section id="original">
        <MyForm onSubmit={value => setSubmitted(JSON.stringify(value))} />
      </section>
      <section id="contact">
        <ContactForm onSubmit={({ email }) => setSubmitted(JSON.stringify({ email }))} />
      </section>
      <section id="draft">
        <DraftForm onSubmit={({ draft }) => setSubmitted(JSON.stringify({ draft }))} />
      </section>
      <output>{submitted}</output>
    </ChakraProvider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
`,
        ),
      ])

      runNpm('install --no-audit --no-fund', consumer)
      runNpm('run typecheck', consumer)
      runNpm('run bundle', consumer)

      const browser = await chromium.launch()
      try {
        const page = await browser.newPage()
        await page.goto(pathToFileURL(join(consumer, 'index.html')).href)
        const contact = page.locator('#contact')
        const input = contact.getByRole('textbox', { name: 'Email' })
        await input.fill('bad')
        await contact.getByRole('button', { name: 'Save' }).click()
        await contact.getByText('Invalid email address', { exact: true }).waitFor()
        expect(await page.locator('output').textContent()).toBe('')

        await input.fill('anna@example.org')
        await contact.getByRole('button', { name: 'Save' }).click()
        await page.getByText('{"email":"anna@example.org"}', { exact: true }).waitFor()

        const original = page.locator('#original')
        await original.getByRole('textbox', { name: 'Email' }).fill('article@example.org')
        await original.getByRole('button', { name: 'Save' }).click()
        await page.getByText('{"email":"article@example.org"}', { exact: true }).waitFor()

        const draft = page.locator('#draft')
        await draft.getByRole('textbox', { name: 'Draft' }).fill('Сохранить текст')
        await draft.getByRole('button', { name: 'Save' }).click()
        await page.getByText('{"draft":"Сохранить текст"}', { exact: true }).waitFor()
      } finally {
        await browser.close()
      }
    } finally {
      await Promise.all([client.close(), server.close()])
      const resolved = await realpath(consumer)
      if (dirname(resolved) === tempRoot) {
        await rm(resolved, { recursive: true })
      }
    }
  },
  240_000,
)
