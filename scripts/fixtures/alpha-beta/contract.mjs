// Изолированная модель. Сигналы проверок и авторизации поступают из теста.
export function createSelector({ failuresToSnapshot, successesToLive }, onLeaveLive = () => {}) {
  let mode
  let epoch = 0
  let successes = 0
  let failures = 0

  return {
    observe({ live, snapshot }) {
      successes = live ? successes + 1 : 0
      failures = live ? 0 : failures + 1
      const holdLive = mode === 'Live' && failures < failuresToSnapshot
      const ready = holdLive || successes >= successesToLive
      const next = ready ? 'Live' : snapshot ? 'Snapshot' : undefined
      if (next !== mode) {
        if (mode === 'Live') { onLeaveLive() }
        mode = next
        epoch++
      }
    },
    route(request) {
      if (!request.authorized) { return { status: 403 } }
      if (!mode) { return { status: 503 } }
      if (request.upgrade && mode !== 'Live') { return { status: 409 } }
      if (!['GET', 'HEAD'].includes(request.method) && request.epoch !== epoch) { return { status: 409 } }
      return { status: 200, mode, epoch }
    },
  }
}

// Модель сравнения уже проверенных сервером свидетельств.
export function canPromote(beta, request) {
  return request.target === 'prod' && request.approved === true
    && beta.gatesPassed === true && beta.healthy === true && beta.schemaCompatible === true
    && Boolean(beta.app) && beta.app === request.app
    && /^[a-f0-9]{40}$/.test(beta.sha) && beta.sha === request.sha
    && /^sha256:[a-f0-9]{64}$/.test(beta.digest) && beta.digest === request.digest
}
