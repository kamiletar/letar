import { spawn } from 'node:child_process'

const shellWord = (word) => "'" + word.replaceAll("'", "'\\''") + "'"

export async function inTerminal({ cwd, env, commands, prompts = [], checkPreview }) {
  const command = commands.map((args) => ['bun', 'run', ...args].map(shellWord).join(' ')).join(' && ')
  const child = spawn('script', ['-qef', '--echo', 'never', '-c', command, '/dev/null'], {
    cwd,
    env: { ...env, TERM: 'dumb', NO_COLOR: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: true,
  })
  const stop = () => {
    if (child.exitCode === null && child.signalCode === null && child.pid) {
      try {
        process.kill(-child.pid, 'SIGTERM')
      } catch {
        // Процесс мог завершиться между проверкой и отправкой сигнала.
      }
    }
  }
  const output = []
  let pending = ''
  let answered = 0
  let nonEmptyAnswers = 0
  let preview
  const timer = setTimeout(stop, 12 * 60_000)
  try {
    const closed = new Promise((resolve, reject) => {
      child.once('error', reject)
      child.once('close', (code) => resolve(code))
      child.stdin.on('error', reject)
    })
    child.stderr.on('data', (text) => output.push(text.toString()))
    child.stdout.setEncoding('utf8')
    child.stdout.on('data', (text) => {
      output.push(text)
      pending += text
      const current = prompts[answered]
      const match = current?.[0].exec(pending)
      if (match) {
        answered += 1
        pending = pending.slice(match.index + match[0].length)
        const answer = typeof current[1] === 'function' ? current[1](match) : current[1]
        if (answer.trim()) { nonEmptyAnswers += 1 }
        child.stdin.write(answer + '\n')
      }
      const url = /Превью: (http:\/\/127\.0\.0\.1:\d+)/.exec(pending)?.[1]
      if (url && checkPreview && !preview) {
        preview = Promise.resolve().then(() => checkPreview(url)).then(
          () => {
            child.stdin.write('\u0003')
            return { url }
          },
          (error) => {
            stop()
            return { error }
          },
        )
      }
    })
    const code = await closed
    const result = await preview
    if (result?.error) { throw result.error }
    if (answered !== prompts.length || (checkPreview ? !result || ![0, 130].includes(code) : code !== 0)) {
      const tail = output.join('').split(/\r?\n/).slice(-24).join('\n')
      const tasks = commands.map(([name]) => name).join(', ')
      throw new Error(`${tasks}: код ${code}, ответы ${answered}/${prompts.length}\n${tail}`)
    }
    return { answered, nonEmptyAnswers, url: result?.url }
  } finally {
    clearTimeout(timer)
    stop()
  }
}
