import { type CityEntry, loadCities, searchCities } from '@letar/forms-core/address'

// Если tsgo восстановил старые декларации поверх JS, ошибка проявится уже при компиляции.
const cities: readonly CityEntry[] = await loadCities()
if (searchCities(cities, 'мск')[0]?.value !== 'Москва') {
  throw new Error('В архиве отсутствует справочник городов')
}
