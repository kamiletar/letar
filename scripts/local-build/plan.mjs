export const apps =
  'letar-landing greenway mera pravda starter-docs form-docs dashboard-agent aira-web animatrona-landing kami-key-the-landing'
    .split(' ')

export const second = 'aboi archetest auth-hub blog dashboard flora form-example mugcup notebook studio time'.split(' ')
export const third =
  'aprel8008 driving-school mandala svoichuzhie animatrona-tracker domwellbes dsperevod grandslamcup kami'.split(' ')
const both = [...apps, ...second]
const supported = [...both, ...third]
export function selectApps(args) {
  if (args.length === 1 && args[0] === '--third') { return third }
  if (args.length === 1 && args[0] === '--second') { return second }
  if (args.length === 1 && args[0] === '--both') { return both }
  if (args.length === 1 && args[0] === '--all') { return apps }
  if (!args.length || args.some((name) => !supported.includes(name))) {
    throw Error('Укажите --all, --second, --both, --third или имена из списка: ' + supported.join(', '))
  }
  return [...new Set(args)]
}

// Включаем только исходники и известные сборочные входы из Git.
export function forbidden(path) {
  return /(^|\/)(?:\.\.?|\.env[^/]*|node_modules|uploads|private-uploads|\.git|\.next|\.npmrc|\.ssh)(\/|$)|\.(key|pem|pfx|p12|enc)$|\\/i
    .test(path)
}
export function inputPath(path) {
  if (forbidden(path)) { return false }
  return /^(src|public|messages|content|examples|scripts)\//.test(path)
    || /^(package\.json|project\.json|tsconfig[\w.-]*\.json|Dockerfile\.production|nginx\.conf|(?:next|postcss|source|tailwind)\.config\.[cm]?[jt]s|mdx-components\.tsx)$/
      .test(path)
}

// Сохраняем ключи вложенных версий Bun. Путь строим по цепочке пакетов,
// поскольку имя со scope само содержит косую черту.
export function dependencies(lock, names) {
  const packages = Object.create(null)
  function walk(name, parents, optional = false) {
    let key
    for (let i = parents.length; i >= 0; i--) {
      const candidate = [...parents.slice(0, i), name].join('/')
      if (Object.hasOwn(lock.packages, candidate)) {
        key = candidate
        parents = parents.slice(0, i)
        break
      }
    }
    if (!key) {
      if (optional) { return }
      throw Error('Нет в bun.lock: ' + name + ' для ' + parents.join('/'))
    }
    if (packages[key]) { return }
    const entry = lock.packages[key]
    if (entry[0].includes('workspace:') || entry[0].includes('://')) { throw Error('Не npm-пакет: ' + key) }
    packages[key] = entry
    const meta = entry[2] ?? {}
    for (const kind of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
      for (const dep of Object.keys(meta[kind] ?? {})) { walk(dep, [...parents, name], kind !== 'dependencies') }
    }
  }
  const direct = {}
  for (const name of names) {
    walk(name, [])
    direct[name] = packages[name][0].slice(name.length + 1)
  }
  return {
    lockfileVersion: 2,
    configVersion: 1,
    workspaces: { '': { name: 'letar-local', dependencies: direct } },
    packages,
  }
}

export const tools =
  ('next nx @nx/nx-linux-x64-gnu @next/swc-linux-x64-gnu typescript @types/node @types/react @types/react-dom react react-dom @emotion/react @emotion/cache @chakra-ui/react @babel/runtime @sentry/browser @sentry/node @tanstack/react-query date-fns lucide-react next-themes nextjs-toploader react-icons yet-another-react-lightbox core-js sharp next-intl react-markdown remark-gfm framer-motion @next/mdx @mdx-js/loader @mdx-js/react @types/mdx fuse.js satori tsx @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities @tanstack/react-form @tanstack/react-table @tanstack/react-virtual @tanstack/table-core @tiptap/extension-image @tiptap/extension-link @tiptap/extension-placeholder @tiptap/extension-underline @tiptap/pm @tiptap/react @tiptap/starter-kit @uiw/react-json-view idb-keyval zod fumadocs-core fumadocs-mdx fumadocs-ui @tailwindcss/postcss tailwindcss')
    .split(' ')

export function runtimeRecipe(recipe, native) {
  if (/^FROM letar-node-runtime:24(?: |$)/m.test(recipe)) {
    if (!native) { throw Error('Нет сборки sharp для musl') }
    recipe += '\nCOPY --from=' + native + ' /modules/ /app/node_modules/@img/\n'
  }
  return recipe.replace(/^COPY ((?:--chown=\S+ )?)(apps\/\S+) /gm, 'COPY --from=compiler $1/work/$2 ')
}

export function cachedBuild(output) {
  // BuildKit повторяет номера шагов в разных сборках одного журнала.
  const step = output.match(/^(#\d+) \[.*?\] RUN .*?(?:node compile\.mjs |bun build )/m)
  return Boolean(step && output.slice(step.index).split(/\r?\n/).includes(step[1] + ' CACHED'))
}

export function buildRequest(args) {
  const flags = args.filter((arg) => arg.startsWith('--submodule='))
  const requested = selectApps(args.filter((arg) => !arg.startsWith('--submodule=')))
  if (!flags.length) { return { requested } }
  const match = flags[0].match(/^--submodule=([a-z0-9-]+)@([0-9a-f]{40})$/)
  if (flags.length !== 1 || !match || !requested.includes(match[1])) {
    throw Error('Нужен один --submodule=имя@SHA выбранного приложения')
  }
  return { requested, override: { name: match[1], sha: match[2] } }
}

export const thirdTools =
  'tus-js-client typograf zxing-wasm @modelcontextprotocol/server pdfjs-dist adm-zip iconv-lite web-ifc @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions @google/model-viewer meshoptimizer three polygon-clipping @types/three next-mdx-remote butterchurn butterchurn-presets hydra-synth shiki swiper zustand shaka-player @xyflow/react use-debounce @chakra-ui/charts react-dadata react-dropzone react-easy-crop react-yandex-metrika @ai-sdk/react ai @ai-sdk/anthropic @keystatic/next @keystatic/core googleapis music-metadata @socket.io/redis-adapter socket.io socket.io-client dompurify @zenstackhq/server yaml decimal.js @noble/hashes @modelcontextprotocol/client uuid grammy'
    .split(' ')

export function libraryProfile(name) {
  if (name === 'animatrona-tracker') { return { lib: 'animatrona-franchise-graph', packages: ['@dagrejs/dagre'] } }
  if (name === 'driving-school') { return { lib: 'contract-generator', packages: ['handlebars', 'puppeteer'] } }
}

export function buildFailure(lines) {
  return lines.find((line) =>
    /FATAL ERROR:|Error occurred prerendering page|AssertionError|Could not load the "sharp"|Can't reach database server/
      .test(line)
  ) ?? lines.find((line) => /TS\d{4}:|Module not found|Error: |not found in|failed to fetch/i.test(line))
}

export function compilerHeap(name) {
  return name === 'driving-school' ? 5120 : 3584
}

// Только отслеживаемые Git публичные страницы комикса. Символические ссылки запрещены.
export function comicFiles(rows) {
  if (!rows.length) { throw Error('Нет страниц комикса в Git') }
  return rows.map((row) => {
    const match =
      /^100644 blob [a-f0-9]{40}\t(uploads\/comics\/7-sester\/(?:episode-01\/(?:cover|webtoon)|biography-[a-z0-9-]+\/page-\d{2})\.webp)$/
        .exec(row)
    if (!match) { throw Error('Недопустимый файл комикса') }
    return match[1]
  })
}

export function guardsDatabase(name) {
  return supported.includes(name) && name !== 'dashboard-agent'
}

export function compilerOptions(name, offline) {
  return '--max-old-space-size=' + compilerHeap(name)
    + (guardsDatabase(name) ? ' --require=/work/no-db.cjs' : '')
    + (offline ? ' --require=/work/offline.cjs' : '')
}

export function applicationProfile(name) {
  if (name === 'mugcup') { return { layer: 'mugcup-html', packages: ['cheerio'] } }
  if (name === 'mandala') { return { layer: 'mandala-dom', packages: ['jsdom'] } }
}
