import ts from 'typescript'
import type { GraphSourceText } from '../sources.js'

import { GRAPH_FACT_VERSION } from './versions.js'

export interface GraphPosition {
  line: number
  column: number
}

export interface GraphDefinition extends GraphPosition {
  id: string
  name: string
  scope: string[]
  kind: 'function' | 'arrow' | 'method' | 'class' | 'type' | 'value'
}

export interface GraphModuleReference extends GraphPosition {
  kind: 'import' | 'reexport'
  specifier: string
  local: string
  imported: string
  typeOnly: boolean
}

export interface GraphExport extends GraphPosition {
  name: string
  local: string
  target?: string
  typeOnly: boolean
}

export interface GraphReference extends GraphPosition {
  kind: 'call' | 'jsx'
  name: string
  context: string
  contextId?: string
  target?: string
  module?: GraphModuleReference
}

export interface GraphUnknown extends GraphPosition {
  reason: 'dynamic' | 'syntax' | 'unresolved-call' | 'member' | 'module'
  context: string
}

export interface GraphFacts {
  version: number
  path: string
  definitions: GraphDefinition[]
  modules: GraphModuleReference[]
  exports: GraphExport[]
  references: GraphReference[]
  unknown: GraphUnknown[]
  incomplete: boolean
}

const allowedSpecifier = /^(?:\.{1,2}\/[\w./-]+|(?:@[\w.-]+\/)?[A-Za-z0-9_][\w./-]*)$/
const validName = /^[$_\p{ID_Start}][$\u200c\u200d\p{ID_Continue}]*$/u

/** Однофайловая программа для разрешения локальных имён. Хост знает только переданный текст. */
function parse(path: string, body: string) {
  const source = ts.createSourceFile(path, body, ts.ScriptTarget.Latest, true)
  const host: ts.CompilerHost = {
    getSourceFile: (name) => name === path ? source : undefined,
    getDefaultLibFileName: () => '',
    getCurrentDirectory: () => '',
    getCanonicalFileName: (name) => name,
    getNewLine: () => '\n',
    useCaseSensitiveFileNames: () => true,
    fileExists: (name) => name === path,
    readFile: (name) => name === path ? body : undefined,
    writeFile: () => undefined,
  }
  const program = ts.createProgram([path], {
    noLib: true,
    noResolve: true,
    allowJs: true,
    types: [],
    jsx: ts.JsxEmit.Preserve,
  }, host)
  return { source, checker: program.getTypeChecker(), diagnostics: program.getSyntacticDiagnostics(source) }
}

type DefinitionSeed = {
  name: string
  kind: GraphDefinition['kind']
  owner: ts.Node
  token: ts.Node
  entersScope: boolean
}

function declaration(node: ts.Node): DefinitionSeed | undefined {
  if (ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) {
    return {
      name: node.name?.text ?? 'default',
      kind: ts.isClassDeclaration(node) ? 'class' : 'function',
      owner: node,
      token: node.name ?? node,
      entersScope: true,
    }
  }
  if (ts.isMethodDeclaration(node) && ts.isIdentifier(node.name)) {
    return { name: node.name.text, kind: 'method', owner: node, token: node.name, entersScope: true }
  }
  if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) {
    return { name: node.name.text, kind: 'type', owner: node, token: node.name, entersScope: false }
  }
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
    const value = node.initializer
    const kind = value && ts.isArrowFunction(value)
      ? 'arrow'
      : value && ts.isFunctionExpression(value)
      ? 'function'
      : 'value'
    return { name: node.name.text, kind, owner: node.parent.parent, token: node.name, entersScope: kind !== 'value' }
  }
  if (ts.isExportAssignment(node) && !node.isExportEquals && !ts.isIdentifier(node.expression)) {
    const kind = ts.isArrowFunction(node.expression)
      ? 'arrow'
      : ts.isFunctionExpression(node.expression)
      ? 'function'
      : 'value'
    return { name: 'default', kind, owner: node, token: node, entersScope: kind !== 'value' }
  }
  return undefined
}

function exportsDeclaration(node: ts.Node) {
  const modifiers = ts.canHaveModifiers(node) ? ts.getModifiers(node) : undefined
  return {
    exported: ts.isExportAssignment(node)
      || Boolean(modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)),
    isDefault: ts.isExportAssignment(node)
      || Boolean(modifiers?.some(({ kind }) => kind === ts.SyntaxKind.DefaultKeyword)),
  }
}

/** Извлекает факты о проверенном тексте. Не открывает импорты и не исполняет исходник. */
export function extractFacts(file: Pick<GraphSourceText, 'path' | 'body'>): GraphFacts {
  const path = file.path.replaceAll('\\', '/')
  const { source, checker, diagnostics } = parse(path, file.body)
  const facts: GraphFacts = {
    version: GRAPH_FACT_VERSION,
    path,
    definitions: [],
    modules: [],
    exports: [],
    references: [],
    unknown: [],
    incomplete: diagnostics.length > 0,
  }
  const scopes = new Map<ts.Node, GraphDefinition>()
  const definitions = new Map<ts.Symbol, GraphDefinition>()
  const importedNames = new Map<ts.Symbol, GraphModuleReference>()
  const position = (offset: number) => {
    const { line, character } = source.getLineAndCharacterOfPosition(offset)
    return { line: line + 1, column: character + 1 }
  }
  const at = (node: ts.Node) => position(node.getStart(source))

  function addDefinition(node: ts.Node, seed: DefinitionSeed, scope: string[]) {
    const location = at(seed.token)
    const definition = {
      ...location,
      name: seed.name,
      kind: seed.kind,
      scope,
      id: JSON.stringify([path, scope, seed.name, location.line, location.column]),
    }
    facts.definitions.push(definition)
    if (seed.entersScope) { scopes.set(node, definition) }
    const name = checker.getSymbolAtLocation(seed.token)
    if (name && !definitions.has(name)) { definitions.set(name, definition) }
    const { exported, isDefault } = exportsDeclaration(seed.owner)
    if (exported && scope.length === 0) {
      facts.exports.push({
        ...location,
        name: isDefault ? 'default' : seed.name,
        local: seed.name,
        target: definition.id,
        typeOnly: seed.kind === 'type',
      })
    }
    return definition
  }

  function addModule(
    node: ts.Node,
    kind: GraphModuleReference['kind'],
    specifier: string,
    local: string,
    imported: string,
    typeOnly: boolean,
    localNode?: ts.Node,
  ) {
    const reference = { ...at(node), kind, specifier, local, imported, typeOnly }
    facts.modules.push(reference)
    const symbol = localNode && checker.getSymbolAtLocation(localNode)
    if (symbol) { importedNames.set(symbol, reference) }
  }

  function recordImport(node: ts.ImportDeclaration, specifier: string) {
    const clause = node.importClause
    if (!clause) { addModule(node, 'import', specifier, '', '', false) }
    if (clause?.name) {
      addModule(clause.name, 'import', specifier, clause.name.text, 'default', clause.isTypeOnly, clause.name)
    }
    const named = clause?.namedBindings
    if (named && ts.isNamespaceImport(named)) {
      addModule(named.name, 'import', specifier, named.name.text, '*', clause!.isTypeOnly, named.name)
    }
    if (named && ts.isNamedImports(named)) {
      for (const entry of named.elements) {
        const imported = entry.propertyName ?? entry.name
        if (ts.isIdentifier(imported)) {
          addModule(
            entry,
            'import',
            specifier,
            entry.name.text,
            imported.text,
            clause!.isTypeOnly || entry.isTypeOnly,
            entry.name,
          )
        }
      }
    }
  }

  function recordReexport(node: ts.ExportDeclaration, specifier: string) {
    const clause = node.exportClause
    if (!clause) { addModule(node, 'reexport', specifier, '*', '*', node.isTypeOnly) }
    else if (ts.isNamespaceExport(clause) && ts.isIdentifier(clause.name)) {
      addModule(clause, 'reexport', specifier, clause.name.text, '*', node.isTypeOnly)
    } else if (ts.isNamedExports(clause)) {
      for (const entry of clause.elements) {
        const original = entry.propertyName ?? entry.name
        if (ts.isIdentifier(entry.name) && ts.isIdentifier(original)) {
          addModule(entry, 'reexport', specifier, entry.name.text, original.text, node.isTypeOnly || entry.isTypeOnly)
        }
      }
    }
  }

  function firstPass(node: ts.Node, scope: string[]) {
    const seed = declaration(node)
    const current = seed && addDefinition(node, seed, scope)
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      const specifier = node.moduleSpecifier
      if (ts.isStringLiteral(specifier) && allowedSpecifier.test(specifier.text)) {
        if (ts.isImportDeclaration(node)) { recordImport(node, specifier.text) }
        else { recordReexport(node, specifier.text) }
      } else { facts.unknown.push({ ...at(node), context: '', reason: 'module' }) }
    }
    ts.forEachChild(node, (child) => firstPass(child, current && seed?.entersScope ? [...scope, current.name] : scope))
  }

  function recordLocalExports(node: ts.Node) {
    if (
      ts.isExportDeclaration(node) && !node.moduleSpecifier && node.exportClause && ts.isNamedExports(node.exportClause)
    ) {
      for (const entry of node.exportClause.elements) {
        const local = entry.propertyName ?? entry.name
        if (ts.isIdentifier(local) && ts.isIdentifier(entry.name)) {
          const symbol = checker.getExportSpecifierLocalTargetSymbol(entry)
          const target = symbol && definitions.get(symbol)?.id
          const imported = symbol && importedNames.get(symbol)
          if (imported) {
            addModule(
              entry,
              'reexport',
              imported.specifier,
              entry.name.text,
              imported.imported,
              node.isTypeOnly || entry.isTypeOnly || imported.typeOnly,
            )
          } else {facts.exports.push({
              ...at(entry),
              name: entry.name.text,
              local: local.text,
              target,
              typeOnly: node.isTypeOnly || entry.isTypeOnly,
            })}
        }
      }
    } else if (ts.isExportAssignment(node) && !node.isExportEquals && ts.isIdentifier(node.expression)) {
      const symbol = checker.getSymbolAtLocation(node.expression)
      const imported = symbol && importedNames.get(symbol)
      if (imported) { addModule(node, 'reexport', imported.specifier, 'default', imported.imported, imported.typeOnly) }
      else {facts.exports.push({
          ...at(node),
          name: 'default',
          local: node.expression.text,
          target: symbol && definitions.get(symbol)?.id,
          typeOnly: false,
        })}
    }
  }

  function recordReference(kind: GraphReference['kind'], expression: ts.Node, context: GraphDefinition | undefined) {
    const location = at(expression)
    const contextName = context?.name ?? ''
    if (kind === 'jsx' && ts.isIdentifier(expression) && /^[a-z]/.test(expression.text)) { return }
    if (ts.isIdentifier(expression) && validName.test(expression.text)) {
      const symbol = checker.getSymbolAtLocation(expression)
      const definition = symbol && definitions.get(symbol)
      const module = symbol && importedNames.get(symbol)
      if (definition && definition.kind !== 'type' || module && !module.typeOnly && module.imported !== '*') {
        facts.references.push({
          ...location,
          kind,
          name: expression.text,
          context: contextName,
          contextId: context?.id,
          target: definition?.id,
          module,
        })
      } else if (!symbol) { facts.unknown.push({ ...location, context: contextName, reason: 'unresolved-call' }) }
    } else if (ts.isPropertyAccessExpression(expression) && ts.isIdentifier(expression.expression)) {
      const symbol = checker.getSymbolAtLocation(expression.expression)
      const module = symbol && importedNames.get(symbol)
      if (module?.imported === '*' && !module.typeOnly) {
        facts.references.push({
          ...location,
          kind,
          name: expression.name.text,
          context: contextName,
          contextId: context?.id,
          module: { ...module, imported: expression.name.text },
        })
      } else { facts.unknown.push({ ...location, context: contextName, reason: 'member' }) }
    } else { facts.unknown.push({ ...location, context: contextName, reason: 'member' }) }
  }

  function secondPass(node: ts.Node, parent?: GraphDefinition) {
    const context = scopes.get(node) ?? parent
    recordLocalExports(node)
    if (ts.isCallExpression(node)) {
      const expression = node.expression
      if (expression.kind === ts.SyntaxKind.ImportKeyword) {
        const argument = node.arguments[0]
        if (argument && ts.isStringLiteral(argument) && allowedSpecifier.test(argument.text)) {
          addModule(node, 'import', argument.text, '', '', false)
        } else { facts.unknown.push({ ...at(node), context: context?.name ?? '', reason: 'dynamic' }) }
      } else { recordReference('call', expression, context) }
    } else if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      recordReference('jsx', node.tagName, context)
    }
    ts.forEachChild(node, (child) => secondPass(child, context))
  }

  firstPass(source, [])
  secondPass(source)
  for (const diagnostic of diagnostics) {
    facts.unknown.push({ ...position(diagnostic.start ?? 0), context: '', reason: 'syntax' })
  }
  for (const entries of [facts.definitions, facts.modules, facts.exports, facts.references, facts.unknown]) {
    entries.sort((a, b) => a.line - b.line || a.column - b.column)
  }
  return facts
}
