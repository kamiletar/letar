type AutofillSuggestionValue = string | number | boolean
type AutofillValue = AutofillSuggestionValue | null | undefined

export interface AutofillFieldSnapshot {
  readonly value: AutofillValue
  readonly touched: boolean
  /** Меняется при правке, даже если пользователь позже возвращает прежнее значение. */
  readonly revision: number
}

type AutofillSnapshot = ReadonlyMap<string, AutofillFieldSnapshot>

export interface AutofillRequest {
  readonly source: string | null
  readonly version: number
  readonly baseline: AutofillSnapshot
}

export interface AutofillResponse {
  readonly source: string
  readonly version: number
  readonly candidates: readonly { readonly path: string; readonly value: unknown }[]
}

export interface AutofillProposal {
  readonly path: string
  readonly source: string
  readonly version: number
  readonly currentValue: AutofillValue
  readonly proposedValue: AutofillSuggestionValue
  readonly selected: boolean
  readonly status: 'available' | 'choice-required' | 'field-changed'
}

type AutofillPlan =
  | { readonly status: 'stale'; readonly proposals: readonly [] }
  | {
    readonly status: 'ready'
    readonly source: string
    readonly version: number
    readonly proposals: readonly AutofillProposal[]
  }

interface AutofillChange {
  readonly path: string
  readonly source: string
  readonly version: number
  readonly previousValue: AutofillValue
  readonly nextValue: AutofillSuggestionValue
}

const stalePlan = { status: 'stale', proposals: [] } as const

/** Нулевой источник обесценивает прежний запрос и не запускает загрузку. */
export function beginAutofillRequest(
  previousVersion: number,
  source: string | null,
  fields: AutofillSnapshot = new Map(),
): AutofillRequest {
  const baseline = new Map<string, AutofillFieldSnapshot>()
  if (source !== null) {
    for (const [path, field] of fields) {
      baseline.set(path, { ...field })
    }
  }
  return { source, version: previousVersion + 1, baseline }
}

function isEmpty(value: AutofillValue): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '')
}

function isSuggestion(value: unknown): value is AutofillSuggestionValue {
  return (typeof value === 'string' && value.trim() !== '')
    || (typeof value === 'number' && Number.isFinite(value))
    || typeof value === 'boolean'
}

function changedSinceRequest(
  request: AutofillRequest,
  path: string,
  current: AutofillFieldSnapshot | undefined,
): boolean {
  const saved = request.baseline.get(path)
  return !saved || !current || saved.revision !== current.revision
    || saved.touched !== current.touched || !Object.is(saved.value, current.value)
}

/** Сравнивает допущенные данные ответа со снимком, не меняя форму. */
export function planAutofill(
  request: AutofillRequest,
  response: AutofillResponse,
  allowedPaths: ReadonlySet<string>,
  currentFields: AutofillSnapshot,
): AutofillPlan {
  if (request.source !== response.source || request.version !== response.version) {
    return stalePlan
  }

  const valuesByPath = new Map<string, Set<AutofillSuggestionValue>>()
  for (const { path, value } of response.candidates) {
    if (!allowedPaths.has(path) || !request.baseline.has(path) || !isSuggestion(value)) {
      continue
    }
    const values = valuesByPath.get(path) ?? new Set<AutofillSuggestionValue>()
    values.add(value)
    valuesByPath.set(path, values)
  }

  const proposals: AutofillProposal[] = []
  for (const [path, values] of valuesByPath) {
    const current = currentFields.get(path)
    const status = changedSinceRequest(request, path, current)
      ? 'field-changed'
      : values.size > 1
      ? 'choice-required'
      : 'available'
    for (const proposedValue of values) {
      if (current?.value === proposedValue) {
        continue
      }
      proposals.push({
        path,
        source: response.source,
        version: response.version,
        currentValue: current?.value,
        proposedValue,
        selected: status === 'available' && !current?.touched && isEmpty(current?.value),
        status,
      })
    }
  }

  return { status: 'ready', source: response.source, version: response.version, proposals }
}

/** Сверяет выбор со свежими значениями и возвращает данные для записи и отмены группы. */
export function prepareAutofillChanges(
  request: AutofillRequest,
  plan: AutofillPlan,
  currentFields: AutofillSnapshot,
  selections?: ReadonlyMap<string, AutofillSuggestionValue>,
): { plan: AutofillPlan; changes: readonly AutofillChange[] } {
  if (plan.status === 'stale' || request.source !== plan.source || request.version !== plan.version) {
    return { plan: stalePlan, changes: [] }
  }

  const proposals: AutofillProposal[] = []
  const changes: AutofillChange[] = []
  for (const proposal of plan.proposals) {
    const current = currentFields.get(proposal.path)
    if (current?.value === proposal.proposedValue) {
      continue
    }
    const status = changedSinceRequest(request, proposal.path, current) ? 'field-changed' : proposal.status
    const chosen = selections ? selections.get(proposal.path) === proposal.proposedValue : proposal.selected
    const selected = chosen && status !== 'field-changed'
    proposals.push({ ...proposal, currentValue: current?.value, selected, status })
    if (selected) {
      changes.push({
        path: proposal.path,
        source: plan.source,
        version: plan.version,
        previousValue: current?.value,
        nextValue: proposal.proposedValue,
      })
    }
  }

  return { plan: { ...plan, proposals }, changes }
}
