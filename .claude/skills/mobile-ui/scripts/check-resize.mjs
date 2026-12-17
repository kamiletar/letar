import { chromium, expect } from '@playwright/test'
import { buildSync } from 'esbuild'

// Изолируем стандартную тему от стилей приложения.
const bundle = buildSync({
  stdin: {
    contents: `
      import { Button, ChakraProvider, defaultSystem } from '@chakra-ui/react'
      import { createRoot } from 'react-dom/client'
      createRoot(document.getElementById('root')).render(
        <ChakraProvider value={defaultSystem}>
          <Button variant={{smDown:'solid',md:'outline'}}>Исходная</Button>
          <Button variant={{mdDown:'solid',md:'outline'}}>Исправленная</Button>
          <Button variant="solid">Solid</Button>
          <Button variant="outline">Outline</Button>
        </ChakraProvider>
      )
    `,
    loader: 'tsx',
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
})
const browser = await chromium.launch({ executablePath: chromium.executablePath() })
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 320, height: 640 } })
  await page.setContent('<div id="root"></div>')
  await page.addStyleTag({ content: '* { transition: none !important }' })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const buttons = page.locator('button')
  await expect(buttons).toHaveCount(4)
  for (const width of [479, 480, 600, 767, 768, 769]) {
    await page.setViewportSize({ width, height: 640 })
    const [original, fixed, solid, outline] = await buttons.evaluateAll((elements) =>
      elements.map((element) => {
        const { backgroundColor, color, borderColor } = getComputedStyle(element)
        return { backgroundColor, color, borderColor }
      })
    )
    console.log(width, original.backgroundColor, fixed.backgroundColor)
    expect(solid.backgroundColor).not.toBe(outline.backgroundColor)
    expect(fixed).toEqual(width < 768 ? solid : outline)
    if (width >= 480 && width < 768) {
      expect(original.backgroundColor).toBe('rgba(0, 0, 0, 0)')
    } else {
      expect(original).toEqual(fixed)
    }
  }
} finally {
  await browser.close()
}
