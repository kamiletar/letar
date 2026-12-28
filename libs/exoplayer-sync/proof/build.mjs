import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const resolve = createRequire(import.meta.url).resolve
const plugin = resolve('@react-native/gradle-plugin/package.json', { paths: [resolve('react-native/package.json')] })
const wrapper = join(dirname(plugin), 'gradle/wrapper/gradle-wrapper.jar')
execFileSync('java', ['-classpath', wrapper, 'org.gradle.wrapper.GradleWrapperMain', ':assembleDebug'], {
  cwd: import.meta.dirname,
  stdio: 'inherit',
})
