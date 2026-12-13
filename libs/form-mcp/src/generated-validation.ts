type SchemaKind = 'string' | 'number' | 'boolean' | 'date'

const string = String.raw`(?:"(?:[^"\\\r\n]|\\["'\\nrt])*"|'(?:[^'\\\r\n]|\\["'\\nrt])*')`
const number = String.raw`[+-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?`
const date = String.raw`new\s+Date\(\s*${string}\s*\)`
const optionalMessage = `(?:\\s*,\\s*${string})?`
const parameters = {
  string: string + optionalMessage,
  number: number + optionalMessage,
  date: date + optionalMessage,
  message: `(?:${string})?`,
  none: '',
}
type Parameters = keyof typeof parameters

const signatures: Record<SchemaKind, Partial<Record<string, Parameters>>> = {
  string: {
    min: 'number',
    max: 'number',
    length: 'number',
    startsWith: 'string',
    endsWith: 'string',
    includes: 'string',
    email: 'message',
    url: 'message',
    uuid: 'message',
    nonempty: 'message',
    trim: 'none',
    toLowerCase: 'none',
    toUpperCase: 'none',
  },
  number: {
    min: 'number',
    max: 'number',
    gt: 'number',
    lt: 'number',
    gte: 'number',
    lte: 'number',
    multipleOf: 'number',
    int: 'message',
    positive: 'message',
    nonnegative: 'message',
    negative: 'message',
    nonpositive: 'message',
  },
  boolean: {},
  date: { min: 'date', max: 'date' },
}

export function isSupportedValidation(validation: string, kind: SchemaKind): boolean {
  const methods = signatures[kind]
  let remaining = validation.trim()
  const methodCall = /^([a-zA-Z]+)\s*\(/
  while (remaining) {
    const call = methodCall.exec(remaining)
    const method = call?.[1]
    if (!call || !method || !Object.hasOwn(methods, method)) {
      return false
    }

    const signature = methods[method]
    if (signature === undefined) {
      return false
    }
    const args = new RegExp(`^\\s*${parameters[signature]}\\s*\\)\\s*`).exec(remaining.slice(call[0].length))
    if (!args) {
      return false
    }

    remaining = remaining.slice(call[0].length + args[0].length)
    if (!remaining) {
      return true
    }
    if (remaining[0] !== '.') {
      return false
    }
    remaining = remaining.slice(1).trimStart()
  }
  return false
}
