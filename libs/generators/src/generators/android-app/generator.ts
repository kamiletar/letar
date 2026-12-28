import { generateFiles, readJson, type Tree } from '@nx/devkit'
import { isPrivateAppSubmodule, templatesDirFor } from '../../utils/tree'

interface AndroidOptions {
  name: string
  applicationId: string
  displayName: string
}

/** Публичный Android-проект с уже существующей очередью или в новом каталоге. */
export function androidAppGenerator(tree: Tree, options: AndroidOptions) {
  const { name, applicationId, displayName } = options
  if (
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name) || !/^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/.test(applicationId)
    || !/^[\p{L}\p{N}][\p{L}\p{N} .-]*$/u.test(displayName)
  ) { throw new Error('Проверьте имя, applicationId и название приложения') }
  const root = 'apps/' + name
  if (
    isPrivateAppSubmodule(tree, name)
    || tree.children(root).some((entry) => entry !== 'tasks' || tree.isFile(root + '/tasks'))
  ) { throw new Error('Каталог занят или приватный') }
  for (const app of tree.children('apps')) {
    for (const ext of ['gradle', 'gradle.kts']) {
      const gradle = tree.read('apps/' + app + '/android/app/build.' + ext, 'utf8') ?? ''
      for (const match of gradle.matchAll(/\bapplicationId\s*=?\s*["']([^"']+)["']/g)) {
        if (match[1] === applicationId) { throw new Error('applicationId уже используется в ' + app) }
      }
    }
  }
  const { dependencies } = readJson(tree, 'package.json')
  const rn = dependencies['react-native']
  if (!/^\d+\.\d+\.\d+$/.test(rn) || !dependencies.react) {
    throw new Error(
      'Нужны версии React и React Native из корня',
    )
  }
  generateFiles(tree, templatesDirFor(import.meta.url), root, {
    ...options,
    rn,
    react: dependencies.react,
    packagePath: applicationId.replaceAll('.', '/'),
    dot: '.',
    tmpl: '',
  })
}
