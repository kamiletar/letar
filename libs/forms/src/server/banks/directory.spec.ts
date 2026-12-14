// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { createLoader, parseDirectory, unpack } from './directory'

const entry =
  '<BICDirectoryEntry BIC="044525225"><ParticipantInfo PtType="20" NameP="ПАО &quot;Банк&quot;" Nnp="Москва" ParticipantStatus="PSAC"/><Accounts Account="30101810400000000225" RegulationAccountType="CRSA" AccountStatus="ACAC"/></BICDirectoryEntry>'
const xml = (s: string) => '<ED807 BusinessDay="2026-12-14">' + s + '</ED807>'
describe('Справочник ЦБ', () => {
  it('распаковывает Windows-1251 и отвергает подмену CRC или обрыв ZIP', async () => {
    const zip = Uint8Array.from(
      atob(
        'UEsDBBQAAAAIANJjjl0YAFjtBgAAAAQAAAAIAAAAZGVtby54bWw7+ODtKwBQSwECFAAUAAAACADSY45dGABY7QYAAAAEAAAACAAAAAAAAAAAAAAAgAEAAAAAZGVtby54bWxQSwUGAAAAAAEAAQA2AAAALAAAAAAA',
      ),
      (c) => c.charCodeAt(0),
    )
    expect(await unpack(zip)).toBe('Банк')
    await expect(unpack(zip.slice(1))).rejects.toThrow()
    const view = new DataView(zip.buffer)
    const central = view.getUint32(zip.length - 6, true)
    zip[central + 16] ^= 1
    await expect(unpack(zip)).rejects.toThrow()
  })
  it('повторяет загрузку после недоступности при первом запуске', async () => {
    let time = 0
    const data = parseDirectory(xml(entry))
    const read = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(data)
    const load = createLoader(read, () => time)
    await expect(load()).rejects.toThrow()
    await expect(load()).rejects.toThrow()
    expect(read).toHaveBeenCalledTimes(1)
    time = 60000
    expect(await load()).toEqual({ ...data, stale: false })
  })
  it('оставляет только действующие корсчета и декодирует название', () => {
    expect(
      parseDirectory(
        xml(
          entry + entry.replace('PtType="20"', 'PtType="90"') + entry.replace('PSAC', 'PSDL')
            + entry.replace('ACAC', 'ACDL') + entry.replace('CRSA', 'TRSA')
            + entry.replace('1040', '1050'),
        ),
      ),
    ).toEqual({
      date: '2026-12-14',
      banks: [{ bik: '044525225', branch: 'Москва', bankName: 'ПАО "Банк"', corrAccount: '30101810400000000225' }],
    })
  })
  it('отклоняет оборванный документ и пустую выборку', () => {
    expect(() => parseDirectory(xml(entry).slice(0, -2))).toThrow()
    expect(() => parseDirectory(xml(''))).toThrow()
  })
  it('объединяет запросы, обновляет через час, ограничивает срок резервной копии', async () => {
    let time = 0
    const data = parseDirectory(xml(entry))
    const read = vi.fn().mockResolvedValueOnce(data).mockRejectedValue(new Error('offline'))
    const load = createLoader(read, () => time)
    await Promise.all([load(), load()])
    await load()
    expect(read).toHaveBeenCalledTimes(1)
    time = 3600001
    expect(await load()).toMatchObject({ ...data, stale: true })
    await load()
    expect(read).toHaveBeenCalledTimes(2)
    time = 86400001
    await expect(load()).rejects.toThrow()
  })
})
