import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { startEditIntentValue } from '@letar/forms-core/edit-intent'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CityEditIntentHostComponent } from '../testing/city-edit-intent-host.component'

function mount(setup: (host: CityEditIntentHostComponent) => void = () => undefined) {
  const fixture = TestBed.createComponent(CityEditIntentHostComponent)
  setup(fixture.componentInstance)
  fixture.detectChanges()
  const host = fixture.nativeElement as HTMLElement
  const city = host.querySelector<HTMLInputElement>('input[data-field-name="city"]')!
  const editIntent = host.querySelector<HTMLElement>('letar-field-edit-intent')!
  const type = (input: HTMLInputElement, value: string) => {
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    fixture.detectChanges()
  }
  const submit = () => {
    host.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }))
    return fixture.componentInstance.submitted
  }
  const options = () => [...document.querySelectorAll<HTMLElement>('[role="listbox"] [role="option"]')]
  return { fixture, city, editIntent, type, submit, options }
}

describe('FieldCityComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] })
  })

  it('явный словарь перекрывает провайдер и сохраняет только выбранный город', async () => {
    const getSuggestions = vi.fn(async () => [])
    const { fixture, city, type, submit, options } = mount((host) => {
      host.source = 'dictionary'
      host.provider = { getSuggestions }
      host.initialValue.city = 'Старый город'
    })
    expect(city.value).toBe('Старый город')
    type(city, 'моск')
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(options()).toHaveLength(1)
      expect(options()[0]?.textContent).toContain('Москва')
    })
    expect(submit()?.['city']).toBe('Старый город')
    options()[0]?.click()
    fixture.detectChanges()
    expect(city.value).toBe('Москва')
    expect(submit()?.['city']).toBe('Москва')
    expect(getSuggestions).not.toHaveBeenCalled()
  })

  it('показывает действие с пользовательской подписью и сохраняет город вне словаря', async () => {
    const { fixture, city, type, submit, options } = mount((host) => {
      host.allowOther = true
    })
    type(city, 'Новый город вне словаря')
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(options()[0]?.textContent).toContain('Другой город')
    })
    options()[0]?.click()
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(submit()?.['city']).toBe('Новый город вне словаря')
    })
  })

  it('выбирает переданный провайдер при отсутствии source', async () => {
    const getSuggestions = vi.fn(async () => [{ label: 'Город из API', value: 'Город из API' }])
    const { fixture, city, type } = mount((host) => {
      host.provider = { getSuggestions }
    })
    type(city, 'го')
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(getSuggestions).toHaveBeenCalled()
      expect(fixture.nativeElement.textContent).toContain('Город из API')
    })
    expect(city.getAttribute('role')).toBeNull()
  })
})

describe('FieldEditIntentComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] })
  })

  it('держит маску вне значения и удаляет черновик после отмены с возвратом фокуса', () => {
    const { fixture, editIntent, submit, type } = mount()
    const button = () => editIntent.querySelector('button')!
    expect(editIntent.textContent).toContain('••••1234')
    expect(editIntent.querySelector('input')).toBeNull()
    expect(submit()?.['secret']).toEqual({ isEdited: false, value: null })
    button().click()
    fixture.detectChanges()
    const editor = editIntent.querySelector('input')!
    expect(document.activeElement).toBe(editor)
    type(editor, 'abc')
    expect(editIntent.querySelector('[role="alert"]')?.textContent).toContain('Введите минимум пять символов')
    type(editor, 'новый ключ')
    expect(submit()?.['secret']).toEqual({ isEdited: true, value: 'новый ключ' })
    button().click()
    fixture.detectChanges()
    expect(document.activeElement).toBe(button())
    expect(editIntent.querySelector('input')).toBeNull()
    expect(submit()?.['secret']).toEqual({ isEdited: false, value: null })
    button().click()
    fixture.detectChanges()
    expect(editIntent.querySelector('input')?.value).toBe('')
  })

  it('показывает начальное значение create mode и учитывает disabled у действия замены', () => {
    const existing = mount((host) => {
      host.disabled = true
    })
    expect(existing.editIntent.querySelector('button')?.disabled).toBe(true)
    existing.fixture.destroy()

    const created = mount((host) => {
      host.initialValue.secret = startEditIntentValue('новый ключ')
    })
    expect(created.editIntent.querySelector('input')?.value).toBe('новый ключ')
    expect(created.editIntent.textContent).not.toContain('••••1234')
  })
})
