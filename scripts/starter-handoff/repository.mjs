import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, realpathSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'

export function within(path, root) {
  return path === root || path.startsWith(root + '/')
}

function isRelative(path) {
  return typeof path === 'string' && path.length > 0 && !/[:\\]/.test(path) && !path.includes('\0')
    && path.split('/').every((part) => part && part !== '.' && part !== '..')
}

function ancestors(path) {
  const parts = path.split('/')
  return parts.map((_, index) => parts.slice(0, index + 1).join('/'))
}

export function isSecretPath(path) {
  const name = path.split('/').at(-1)
  return /^\.env(?:$|\.)/i.test(name) && name.toLowerCase() !== '.env.example'
    || /\.(?:pem|pfx|p12|key)$/i.test(name)
    || /^(?:id_(?:rsa|ed25519)|\.npmrc|\.netrc|\.pgpass)$/i.test(name)
}

function tracked(directory) {
  const stdout = execFileSync('git', ['-C', directory, 'ls-files', '--stage', '-z'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  return stdout.split('\0').filter(Boolean).map((entry) => {
    const tab = entry.indexOf('\t')
    const [mode, , stage] = entry.slice(0, tab).split(' ')
    return { mode, path: entry.slice(tab + 1), stage }
  }).filter(({ path }) => isRelative(path))
}

export function openRepository(directory, allowedPrivate = []) {
  const root = realpathSync(directory)
  const entries = tracked(root)
  const submodules = entries.filter(({ mode }) => mode === '160000').map(({ path }) => path)
  const allowed = new Set(allowedPrivate)
  if ([...allowed].some((path) => !submodules.includes(path))) {
    throw new Error('В --allow-private укажи точный путь зарегистрированного submodule из отчёта.')
  }
  const files = new Map(entries.filter(({ mode }) => mode !== '160000').map((entry) => [entry.path, entry]))
  const unavailable = new Set()
  for (const submodule of allowed) {
    const localPath = physical(submodule)
    if (!localPath || !lstatSync(localPath).isDirectory()) {
      unavailable.add(submodule)
      continue
    }
    try {
      const actual = execFileSync('git', ['-C', localPath, 'rev-parse', '--show-toplevel'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      }).trim()
      if (realpathSync(actual) !== realpathSync(localPath)) {
        unavailable.add(submodule)
        continue
      }
      for (const entry of tracked(localPath)) {
        files.set(`${submodule}/${entry.path}`, entry)
      }
    } catch {
      unavailable.add(submodule)
    }
  }

  function physical(path) {
    if (!isRelative(path)) { return undefined }
    try {
      if (ancestors(path).some((part) => lstatSync(resolve(root, part)).isSymbolicLink())) { return undefined }
      const candidate = realpathSync(resolve(root, path))
      const local = relative(root, candidate)
      if (!local || isAbsolute(local) || local === '..' || local.startsWith('..' + sep)) { return undefined }
      return candidate
    } catch {
      return undefined
    }
  }

  function eligibility(path) {
    const entry = files.get(path)
    if (!entry || entry.stage !== '0' || !/^100[67]\d{2}$/.test(entry.mode) || isSecretPath(path)) { return undefined }
    const file = physical(path)
    return file && lstatSync(file).isFile() ? file : undefined
  }

  return {
    privatePaths: submodules,
    privateState(path) {
      const submodule = submodules.find((candidate) => within(path, candidate))
      if (!submodule) { return 'public' }
      if (!allowed.has(submodule)) { return 'permission-required' }
      return unavailable.has(submodule) ? 'source-missing' : 'allowed'
    },
    files(path) {
      return [...files.keys()].filter((file) => within(file, path) && !isSecretPath(file)).sort()
    },
    includes(path) {
      return Boolean(eligibility(path))
    },
    read(path) {
      const file = eligibility(path)
      return file ? readFileSync(file, 'utf8') : undefined
    },
    readBytes(path) {
      const file = eligibility(path)
      return file ? readFileSync(file) : undefined
    },
    revision(path) {
      const submodule = submodules.find((candidate) => within(path, candidate))
      const directory = submodule ? physical(submodule) : root
      if (!directory) { return null }
      try {
        return execFileSync('git', ['-C', directory, 'rev-parse', 'HEAD'], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
        }).trim()
      } catch {
        return null
      }
    },
  }
}
