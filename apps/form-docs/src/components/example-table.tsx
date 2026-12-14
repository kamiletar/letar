'use client'

import { ADAPTER_INSTALL, type AdapterKey } from '@/lib/adapter-install'
import { useSkin } from './skin/skin-context'

const keys = Object.keys(ADAPTER_INSTALL) as AdapterKey[]
const names: Record<AdapterKey, string> = {
  'react-chakra': 'React Chakra',
  'react-shadcn': 'React shadcn',
  'react-headless': 'React Headless',
  'vue-headless': 'Vue Headless',
  'vue-shadcn': 'Vue shadcn',
  angular: 'Angular',
}

export function ExampleTable(
  { lang, rows }: { lang: string; rows: { title: string; slug: string; keys: AdapterKey[] }[] },
) {
  const { adapter, setAdapter } = useSkin()
  const ru = lang === 'ru'
  return (
    <div className="not-prose text-sm">
      <label className="block xl:hidden">
        {ru ? 'Сравнить примеры' : 'Compare examples'}
        <select
          className="ms-2 rounded-md border bg-fd-background p-2"
          value={adapter}
          onChange={(event) => setAdapter(event.target.value as AdapterKey)}
        >
          {keys.map((key) => <option key={key} value={key}>{names[key]}</option>)}
        </select>
      </label>
      <table className="mt-4 w-full table-fixed text-left text-xs">
        <thead>
          <tr>
            <th scope="col">{ru ? 'Тема' : 'Topic'}</th>
            {keys.map((key) => (
              <th className={adapter === key ? 'p-1' : 'hidden p-1 xl:table-cell'} key={key} scope="col">
                {names[key]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.slug} className="border-t border-fd-border">
              <th scope="row" className="py-3">{row.title}</th>
              {keys.map((key) => (
                <td className={adapter === key ? 'bg-fd-secondary p-1' : 'hidden p-1 xl:table-cell'} key={key}>
                  {row.keys.includes(key)
                    ? (
                      <a
                        className="text-fd-primary underline"
                        aria-label={row.title + ' · ' + names[key]}
                        href={'/' + lang + '/docs/' + row.slug + '?fw=' + ADAPTER_INSTALL[key].framework + '&variant='
                          + key}
                      >
                        {ru ? 'Код' : 'Code'}
                      </a>
                    )
                    : <span className="text-fd-muted-foreground">{ru ? 'Не проверено' : 'Unverified'}</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
