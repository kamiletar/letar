import { createLoader, download } from './directory'

/** Общий для процесса Node.js кэш. Обновляется при первом запросе после истечения часа. */
export const getBankDirectory = createLoader(download)
