import { check, inspect, read, skills } from './check-skill-common.mjs'
const { parse } = Bun.YAML
check(() => {
  let errors = 0, manual = 0, total = 0
  for (const { path, folder, name, text } of skills()) {
    total++
    const policyFile = folder + '/agents/openai.yaml'
    const issue = (key) => {
      errors++
      console.log(path, key)
    }
    const header = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text)
    if (!header) {
      issue('frontmatter')
      continue
    }
    const source = inspect(policyFile) === 'missing' ? '' : read(policyFile)
    let meta, settings
    try {
      meta = parse(header[1])
      settings = source ? parse(source) : {}
    } catch {
      issue('ошибка YAML')
      continue
    }
    if (meta?.name !== name || !/^[a-z0-9-]{1,64}$/.test(name)) { issue('name') }
    if (typeof meta?.description !== 'string' || !meta.description.trim() || meta.description.length > 1024) {
      issue('description')
    }
    const disabled = meta?.['disable-model-invocation']
    const implicit = settings?.policy?.allow_implicit_invocation
    if (disabled === true) { manual++ }
    if (disabled !== undefined && typeof disabled !== 'boolean') { issue('disable-model-invocation') }
    if ((implicit === undefined ? true : implicit) !== (disabled !== true)) {
      issue('policy.allow_implicit_invocation')
    }
  }
  console.log(`Навыков: ${total}, только явный вызов: ${manual}, ошибок: ${errors}`)
  return errors
})
