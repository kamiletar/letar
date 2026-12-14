import { type AdapterKey, getAdapterInstall } from './adapter-install'

export const PACKAGE_MANAGERS = ['npm', 'bun', 'pnpm'] as const
export type PackageManager = (typeof PACKAGE_MANAGERS)[number]

export function formatInstallCommand(adapter: AdapterKey, manager: PackageManager): string {
  const verb = manager === 'npm' ? 'install' : 'add'
  return `${manager} ${verb} ${getAdapterInstall(adapter).installArgs.join(' ')}`
}
