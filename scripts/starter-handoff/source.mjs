import { posix } from 'node:path'
import ts from 'typescript'

const sourceFile = /\.[cm]?[jt]sx?$/
const nextConfig = /(?:^|\/)next\.config\.[cm]?[jt]s$/
const envName = /^[A-Z_][A-Z_0-9]*$/
const fileWrite = /^(?:mkdir|appendFile|writeFile|createWriteStream|rename|copyFile)(?:Sync)?$/
const mediaDirectory = /^(?:\.\/)?(?:public\/uploads|uploads|media|storage|data)(?:\/[a-z0-9_-]+)*\/?$/i
const webUrl = /^https?:\/\//
const localModule = /^\.{1,2}\//

export function inspectFile(path, root, source, add) {
  const projectPath = posix.relative(root, path)
  if (posix.basename(path) === '.env.example') {
    for (const match of source.matchAll(/^(?:export\s+)?([A-Z_][A-Z_0-9]*)\s*=/gm)) {
      recordEnv(match[1], { path }, 'example')
    }
    return
  }
  if (!sourceFile.test(path)) { return }
  const parsed = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)
  const envNode = (node) =>
    ts.isPropertyAccessExpression(node) && node.name.text === 'env'
    && ts.isIdentifier(node.expression) && node.expression.text === 'process'
  const stringValue = (node) => node && ts.isStringLiteralLike(node) ? node.text : undefined
  const where = (node) => ({ path, line: parsed.getLineAndCharacterOfPosition(node.getStart(parsed)).line + 1 })

  function recordEnv(name, location, phase) {
    if (envName.test(name)) { add.env(name, phase, location) }
    else { add.issue('review', 'dynamic-env', location, 'Укажи имена переменных, читаемых этим кодом.') }
  }

  function recordImport(specifier, location) {
    const resolved = specifier && posix.relative(root, posix.join(posix.dirname(path), specifier))
    const starterEslint = projectPath === 'eslint.config.mjs'
      && specifier === posix.relative(root, 'eslint.config.mjs')
      && source.trim() === `export { default } from '${specifier}'`
    if (starterEslint) { return }
    if (!specifier) {
      add.issue('review', 'dynamic-import', location, 'Определи модули, которые загружаются при сборке и запуске.')
    } else if (
      /^[a-zA-Z]:[\\/]|^[\\/]|^file:/i.test(specifier)
      || (localModule.test(specifier) && (resolved === '..' || resolved.startsWith('../')))
    ) {
      add.issue(
        'blocker',
        'outside-import',
        location,
        'Замени путь за пределы пакета явной зависимостью или локальным импортом.',
      )
    } else {
      add.import(specifier, location)
    }
  }

  function visit(node) {
    const location = () => where(node)
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      recordImport(stringValue(node.moduleSpecifier), location())
    }
    if (ts.isCallExpression(node)) {
      const { expression, arguments: args } = node
      const name = ts.isIdentifier(expression)
        ? expression.text
        : ts.isPropertyAccessExpression(expression)
        ? expression.name.text
        : undefined
      if (expression.kind === ts.SyntaxKind.ImportKeyword || name === 'require') {
        recordImport(stringValue(args[0]), location())
      }
      if (name && fileWrite.test(name)) {
        const directory = args.map(stringValue).find((value) => value && mediaDirectory.test(value))
        if (directory) { add.media(directory.replace(/^\.\//, '').replace(/\/$/, ''), location()) }
        else {add.issue(
            'review',
            'filesystem-write',
            location(),
            'Определи постоянное хранилище и способ переноса файлов.',
          )}
      }
      if (name === 'fetch' && webUrl.test(stringValue(args[0]) ?? '')) {
        add.service('external-http', location())
      }
    }
    if (envNode(node)) {
      const parent = node.parent
      const phase = nextConfig.test(projectPath) ? 'build' : 'runtime'
      const access = ts.isPropertyAccessExpression(parent) && parent.expression === node
      const element = ts.isElementAccessExpression(parent) && parent.expression === node
      const name = access ? parent.name.text : element ? stringValue(parent.argumentExpression) : undefined
      if (name) { recordEnv(name, location(), name.startsWith('NEXT_PUBLIC_') ? 'build' : phase) }
      else if (ts.isVariableDeclaration(parent) && ts.isObjectBindingPattern(parent.name)) {
        for (const field of parent.name.elements) {
          const key = field.propertyName ?? field.name
          if (!field.dotDotDotToken && (ts.isIdentifier(key) || ts.isStringLiteral(key))) {
            recordEnv(key.text, where(field), key.text.startsWith('NEXT_PUBLIC_') ? 'build' : phase)
          } else {
            add.issue('review', 'dynamic-env', where(field), 'Укажи имена переменных, читаемых этим кодом.')
          }
        }
      } else { add.issue('review', 'dynamic-env', location(), 'Укажи имена переменных, читаемых этим кодом.') }
    }
    ts.forEachChild(node, visit)
  }
  visit(parsed)
  if (nextConfig.test(projectPath) && /\.\.\/\.\.|\b(?:outputFileTracingRoot|transpilePackages)\b/.test(source)) {
    add.issue(
      'review',
      'next-config',
      { path },
      'Проверь корень трассировки Next.js и переносимость workspace-пакетов.',
    )
  }
}
