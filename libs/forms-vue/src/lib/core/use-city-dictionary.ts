import { type CityEntry, loadCities, searchCities } from '@letar/forms-core/address'
import type { PropType } from 'vue'

export const citySourceProps = {
  source: { type: String as PropType<'dictionary' | 'provider'>, default: undefined },
  limit: { type: Number, default: 20 },
  allowOther: { type: Boolean, default: true },
  otherLabel: { type: String, default: 'Другой город' },
}

export function useCityDictionary(options: { readonly limit: number }) {
  return {
    loadOptions: async (query: string) => searchCities(await loadCities(), query, options.limit),
    loadSelected: async (value: string | number): Promise<CityEntry | null> =>
      typeof value === 'string' && value
        ? (await loadCities()).find((city) => city.value === value) ?? { name: value, region: '', value }
        : null,
    getLabel: (item: unknown) => (item as CityEntry).name,
    getValue: (item: unknown) => (item as CityEntry).value,
    getDescription: (item: unknown) => {
      const { name, region } = item as CityEntry
      return region && name !== region ? region : undefined
    },
    onCreate: async (text: string) => {
      const name = text.trim()
      return name ? { label: name, value: name } : null
    },
  }
}
