import { output, readJson, type Tree, writeJson } from '@nx/devkit'
import { parse } from 'smol-toml'

const name = 'form-mcp'
const command = 'bun'
const args = ['x', '--package', '@letar/form-mcp@2.7.0', name]

function isTable(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function addClaudeServer(tree: Tree) {
  const path = '.mcp.json'
  try {
    const config: unknown = tree.exists(path) ? readJson(tree, path) : {}
    if (!isTable(config)) { throw new Error() }
    const servers = config.mcpServers === undefined ? {} : config.mcpServers
    if (!isTable(servers)) { throw new Error() }
    if (!Object.hasOwn(servers, name)) {
      writeJson(tree, path, {
        ...config,
        mcpServers: { ...servers, [name]: { type: 'stdio', command, args } },
      })
    }
  } catch {
    output.warn({ title: `Сохранили ${path}. Добавь form-mcp по инструкции Starter.` })
  }
}

function addCodexServer(tree: Tree) {
  const path = '.codex/config.toml'
  const current = tree.read(path, 'utf8') ?? ''
  try {
    const servers = parse(current).mcp_servers
    if (isTable(servers) && Object.hasOwn(servers, name)) { return }
    const newline = current.includes('\r\n') ? '\r\n' : '\n'
    const separator = current ? (current.endsWith('\n') ? newline : newline + newline) : ''
    const updated = current + separator + [
      `[mcp_servers.${name}]`,
      `command = "${command}"`,
      `args = ${JSON.stringify(args)}`,
      '',
    ].join(newline)
    parse(updated)
    tree.write(path, updated)
  } catch {
    output.warn({ title: `Сохранили ${path}. Добавь form-mcp по инструкции Starter.` })
  }
}

export function installFormMcp(tree: Tree) {
  addClaudeServer(tree)
  addCodexServer(tree)
}
