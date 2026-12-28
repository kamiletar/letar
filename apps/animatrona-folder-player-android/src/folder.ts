export interface FolderPort {
  restore(): Promise<string | null>
  choose(): Promise<string | null>
  forget(): Promise<null>
}

export async function folderAction(port: FolderPort, action: keyof FolderPort, previous: string | null) {
  try {
    const value = await port[action]()
    return { name: action === 'choose' ? value ?? previous : value, error: '' }
  } catch (error) {
    const code = (error as { code?: string })?.code
    return {
      name: action === 'restore' ? null : previous,
      error: code === 'missing'
        ? 'Папка недоступна. Подключите накопитель или выберите другую папку.'
        : 'Нет доступа к папке. Выберите её ещё раз.',
    }
  }
}
