import { provideZonelessChangeDetection } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import type { CreatedOption, LoadContext, SelectionActionContext, UpdatedOption } from '@letar/forms-core/uikit'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FieldComboboxHostComponent } from '../testing/field-combobox-host.component'
import { FieldComboboxComponent, type FieldComboboxOption } from './field-combobox.component'

function mount(setup: (host: FieldComboboxHostComponent) => void = () => undefined) {
  const fixture = TestBed.createComponent(FieldComboboxHostComponent)
  setup(fixture.componentInstance)
  fixture.detectChanges()
  const component = fixture.debugElement.query(By.directive(FieldComboboxComponent))
    .componentInstance as FieldComboboxComponent
  const input = fixture.nativeElement.querySelector('input[role="combobox"]') as HTMLInputElement
  const key = (key: string) => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true }))
    fixture.detectChanges()
  }
  const type = (value: string) => {
    input.value = value
    input.dispatchEvent(new Event('input', { bubbles: true }))
    fixture.detectChanges()
  }
  const listbox = () => document.getElementById(input.getAttribute('aria-controls') ?? '')
  const selected = () => component.control()?.value
  return { fixture, input, key, type, listbox, selected }
}

describe('FieldComboboxComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] })
  })

  it('связывает label, input и CDK overlay, группирует опции и пропускает недоступные', () => {
    const { fixture, input, key, listbox, selected } = mount()
    vi.spyOn(input, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 10, 250, 32))
    key('ArrowDown')
    const popup = listbox()
    expect(popup?.closest('.cdk-overlay-pane')).toBeTruthy()
    expect(popup?.closest<HTMLElement>('.cdk-overlay-pane')?.style.minWidth).toBe('250px')
    expect(input.labels?.[0]?.textContent).toContain('Город')
    expect([...popup!.querySelectorAll('[role="group"]')].map((group) => group.getAttribute('aria-label')))
      .toEqual(['Центр', 'Северо-Запад'])
    const activeOption = () => document.getElementById(input.getAttribute('aria-activedescendant') ?? '')
    expect(activeOption()?.textContent).toBe('Москва')
    expect(activeOption()?.querySelector('.custom-option.active')).toBeTruthy()
    expect(popup?.querySelector('[aria-busy="true"]')?.textContent).toBe('Сергиев Посад')

    key('ArrowDown')
    expect(activeOption()?.textContent).toBe('Псков')
    key('Home')
    expect(activeOption()?.textContent).toBe('Москва')
    key('End')
    expect(activeOption()?.textContent).toBe('Псков')
    key('Enter')
    expect(selected()).toBe('psk')
    expect(input.value).toBe('Псков')
    expect(listbox()).toBeNull()

    key('ArrowDown')
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    fixture.detectChanges()
    expect(listbox()).toBeNull()
  })

  it('отделяет запрос от значения, обновляет статичные options и восстанавливает подпись по Escape и blur', () => {
    const { fixture, input, type, key, listbox, selected } = mount((host) => {
      host.initialValue.city = 'msk'
      host.renderValue = (option) => `Город: ${option.label}`
    })
    expect(input.value).toBe('Город: Москва')
    type('столица')
    expect(listbox()?.querySelector('[role="option"]')?.textContent).toBe('Москва')
    expect(selected()).toBe('msk')
    key('Escape')
    expect(input.value).toBe('Город: Москва')
    fixture.componentInstance.options.set([{ value: 'msk', label: 'Новая Москва' }])
    fixture.detectChanges()
    expect(input.value).toBe('Город: Новая Москва')
    type('поиск')
    input.dispatchEvent(new FocusEvent('blur'))
    fixture.detectChanges()
    expect(input.value).toBe('Город: Новая Москва')
    expect(listbox()).toBeNull()
  })

  it('гидратирует выбранную запись, отменяет старый поиск и подтверждает только актуальную выдачу', async () => {
    const pending = new Map<string, { signal: AbortSignal; resolve: (options: FieldComboboxOption[]) => void }>()
    const loadOptions = vi.fn((search: string, { signal }: LoadContext) =>
      new Promise<FieldComboboxOption[]>((resolve) => pending.set(search, { signal, resolve }))
    )
    const loadSelected = vi.fn(async () => ({ value: 'saved', label: 'Сохранённый город' }))
    const { fixture, input, type, key, listbox } = mount((host) => {
      host.initialValue.city = 'saved'
      host.loadOptions = loadOptions
      host.loadSelected = loadSelected
      host.minChars = 2
    })
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(input.value).toBe('Сохранённый город')
    })
    expect(loadSelected).toHaveBeenCalledWith('saved', expect.objectContaining({ deps: {} }))
    expect(loadOptions).not.toHaveBeenCalled()
    type('а')
    expect(loadOptions).not.toHaveBeenCalled()
    type('аб')
    const previous = pending.get('аб')!
    type('бв')
    expect(previous.signal.aborted).toBe(true)
    pending.get('бв')!.resolve([{ value: 'latest', label: 'Ответ сервера' }])
    previous.resolve([{ value: 'old', label: 'Старый ответ' }])
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(listbox()?.querySelector('[role="option"]')?.textContent).toBe('Ответ сервера')
    })
    key('Enter')
    expect(input.value).toBe('Ответ сервера')
    expect(loadSelected).toHaveBeenCalledTimes(1)
  })

  it('показывает ошибку загрузки и повторяет запрос по кнопке', async () => {
    const loadOptions = vi.fn<NonNullable<FieldComboboxHostComponent['loadOptions']>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue([{ value: 'ok', label: 'Готово' }])
    const onLoadError = vi.fn()
    const { fixture, type, listbox } = mount((host) => {
      host.loadOptions = loadOptions
      host.onLoadError = onLoadError
    })
    type('го')
    let retry: HTMLButtonElement | undefined
    await vi.waitFor(() => {
      fixture.detectChanges()
      retry = listbox()?.closest('.cdk-overlay-pane')?.querySelector('button') ?? undefined
      expect(retry?.textContent).toBe('Повторить')
    })
    expect(onLoadError).toHaveBeenCalledWith(expect.any(Error))
    retry!.click()
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(listbox()?.querySelector('[role="option"]')?.textContent).toBe('Готово')
    })
    expect(loadOptions).toHaveBeenCalledTimes(2)
  })

  it('объединяет быстрый ввод в один запрос после debounce', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      const loadOptions = vi.fn(async () => [])
      const { type } = mount((host) => {
        host.loadOptions = loadOptions
        host.debounce = 30
      })
      type('мо')
      await vi.advanceTimersByTimeAsync(20)
      type('мос')
      await vi.advanceTimersByTimeAsync(29)
      expect(loadOptions).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1)
      expect(loadOptions).toHaveBeenCalledExactlyOnceWith('мос', expect.objectContaining({ deps: {} }))
    } finally {
      vi.useRealTimers()
    }
  })

  it('применяет onCreate/onUpdate, показывает ожидающий выбор до подтверждения и передаёт deps', async () => {
    let finishCreate!: (option: CreatedOption) => void
    const onCreate = vi.fn((_search: string, context: SelectionActionContext) => {
      context.optimistic({ label: 'Сохраняется' })
      return new Promise<CreatedOption>((resolve) => {
        finishCreate = resolve
      })
    })
    const onUpdate = vi.fn<NonNullable<FieldComboboxHostComponent['onUpdate']>>()
      .mockResolvedValue({ value: 'new', label: 'Тверь (правка)' } satisfies UpdatedOption)
    const { fixture, input, key, type, listbox, selected } = mount((host) => {
      host.initialValue.country = 'ru'
      host.dependsOn = 'country'
      host.onCreate = onCreate
      host.onUpdate = onUpdate
    })
    type('Тверь')
    expect(listbox()?.querySelector('[role="option"]')?.textContent).toContain('Добавить «Тверь»')
    key('Enter')
    expect(input.value).toBe('Сохраняется')
    expect(selected()).toBe('')
    expect(onCreate).toHaveBeenCalledWith('Тверь', expect.objectContaining({ deps: { country: 'ru' } }))
    finishCreate({ value: 'new', label: 'Тверь' })
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(input.value).toBe('Тверь')
      expect(selected()).toBe('new')
    })
    const edit = fixture.nativeElement.querySelector('button[aria-label="Изменить: Тверь"]') as HTMLButtonElement
    edit.click()
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(input.value).toBe('Тверь (правка)')
    })
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ value: 'new' }),
      expect.objectContaining({
        deps: { country: 'ru' },
      }),
    )
  })

  it('блокирует поле без родителя, передаёт родителя в loaders и очищает выбор при его смене', async () => {
    const loadOptions = vi.fn(async (_query: string, { deps }: LoadContext) => [{
      value: String(deps['country']),
      label: 'Город',
    }])
    const { fixture, input, key, listbox, selected } = mount((host) => {
      host.dependsOn = 'country'
      host.loadOptions = loadOptions
      host.minChars = 0
    })
    expect(input.disabled).toBe(true)
    expect(input.placeholder).toContain('Страна')
    key('ArrowDown')
    expect(loadOptions).not.toHaveBeenCalled()
    const country = fixture.nativeElement.querySelector('input#country') as HTMLInputElement
    const changeCountry = (value: string) => {
      country.value = value
      country.dispatchEvent(new Event('input', { bubbles: true }))
      fixture.detectChanges()
    }
    changeCountry('ru')
    expect(input.disabled).toBe(false)
    key('ArrowDown')
    await vi.waitFor(() => {
      fixture.detectChanges()
      expect(listbox()?.querySelector('[role="option"]')?.textContent).toBe('Город')
    })
    expect(loadOptions).toHaveBeenCalledWith('', expect.objectContaining({ deps: { country: 'ru' } }))
    key('Enter')
    expect(selected()).toBe('ru')
    changeCountry('de')
    expect(selected()).toBe('')
    expect(input.value).toBe('')
    expect(fixture.nativeElement.querySelector('[aria-live="polite"]')?.textContent).toContain('очищено')
  })

  it('при смене родителя снимает оптимистичный выбор и игнорирует подтверждение от прежнего родителя', async () => {
    let finishCreate!: (option: CreatedOption) => void
    const { fixture, input, key, type, listbox, selected } = mount((host) => {
      host.initialValue.country = 'ru'
      host.dependsOn = 'country'
      host.onCreate = (_search, context) => {
        context.optimistic({ label: 'Сохраняется' })
        return new Promise<CreatedOption>((resolve) => {
          finishCreate = resolve
        })
      }
    })
    type('Тверь')
    key('Enter')
    expect(input.value).toBe('Сохраняется')

    const country = fixture.nativeElement.querySelector('input#country') as HTMLInputElement
    country.value = 'de'
    country.dispatchEvent(new Event('input', { bubbles: true }))
    fixture.detectChanges()
    expect(input.value).toBe('')

    finishCreate({ value: 'tver', label: 'Тверь' })
    await fixture.whenStable()
    expect(selected()).toBe('')
    key('ArrowDown')
    expect(listbox()?.textContent).not.toContain('Тверь')
  })
})
