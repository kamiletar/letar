import {
  type AfterViewInit,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  Input,
  ViewChild,
} from '@angular/core'
import {
  type AddressProvider,
  type AddressSuggestion,
  type CityEntry,
  createDaDataProvider,
  loadCities,
  searchCities,
} from '@letar/forms-core/address'
import { createAddressSuggestions } from '../core/address-suggestions'
import { FieldBase } from '../core/field-base'
import { FieldComboboxComponent } from './field-combobox.component'

/**
 * Выбор города из локального словаря или ввод с подсказками адресного провайдера.
 */
@Component({
  selector: 'letar-field-city',
  standalone: true,
  imports: [FieldComboboxComponent],
  template: `
    @if (usesDictionary) {
      <letar-field-combobox
        [name]="name"
        [label]="label"
        [placeholder]="placeholder"
        [loadOptions]="loadCityOptions"
        [loadSelected]="loadSelectedCity"
        [getLabel]="cityLabel"
        [getValue]="cityValue"
        [getDescription]="cityDescription"
        [minChars]="0"
        [debounce]="0"
        [onCreate]="allowOther ? createCity : undefined"
        [createLabel]="otherLabel"
      />
    } @else if (control(); as ctrl) {
      <div class="letar-field" [attr.data-field-name]="name">
        @if (resolvedLabel()) {
          <span class="letar-field__label">{{ resolvedLabel() }}{{ isRequired() ? ' *' : '' }}</span>
        }
        <div #container class="letar-field__address" style="position: relative">
          <input
            type="text"
            class="letar-field__control"
            [value]="addr.inputValue()"
            [placeholder]="resolvedPlaceholder() ?? 'Введите город'"
            [attr.data-field-name]="name"
            (input)="onInput($event, ctrl)"
            (focus)="addr.handleFocus()"
            (blur)="onBlur(ctrl)"
            (keydown)="addr.handleKeydown($event)"
          />
          @if (addr.isLoading()) {
            <span class="letar-field__address-spinner">…</span>
          }
          @if (addr.isOpen() && addr.suggestions().length > 0) {
            <ul class="letar-field__address-suggestions">
              @for (suggestion of addr.suggestions(); track suggestion.value + $index; let i = $index) {
                <li
                  [class]="i === addr.highlightedIndex() ? 'letar-field__address-suggestion--highlighted' : ''"
                  (mousedown)="onSuggestionMousedown($event, suggestion)"
                >{{ suggestion.label }}</li>
              }
            </ul>
          }
        </div>
        @if (hasError()) {
          <span class="letar-field__error" role="alert">{{ errorMessage() }}</span>
        }
      </div>
    }
  `,
})
export class FieldCityComponent extends FieldBase implements AfterViewInit {
  @Input()
  source?: 'dictionary' | 'provider'
  @Input()
  provider?: AddressProvider
  @Input()
  token?: string
  @Input()
  minChars = 2
  @Input()
  debounceMs = 300
  @Input()
  limit = 20
  @Input()
  allowOther = true
  @Input()
  otherLabel = 'Добавить свой город'

  protected get usesDictionary(): boolean {
    return this.source === 'dictionary' || (this.source === undefined && !this.provider && !this.token)
  }

  protected readonly loadCityOptions = async (search: string) => searchCities(await loadCities(), search, this.limit)
  protected readonly loadSelectedCity = async (value: string): Promise<CityEntry | null> =>
    value ? (await loadCities()).find((city) => city.value === value) ?? { name: value, region: '', value } : null
  protected readonly cityLabel = (city: CityEntry) => city.name
  protected readonly cityValue = (city: CityEntry) => city.value
  protected readonly cityDescription = (city: CityEntry) =>
    city.region !== city.name ? city.region || undefined : undefined
  protected readonly createCity = async (search: string) => {
    const name = search.trim()
    return name ? { value: name, label: name } : null
  }

  @ViewChild('container')
  private readonly containerRef?: ElementRef<HTMLElement>

  private readonly destroyRef = inject(DestroyRef)
  private readonly tokenProvider = computed(() => (this.token ? createDaDataProvider({ token: this.token }) : null))

  protected readonly addr = createAddressSuggestions({
    getProvider: () => this.provider ?? this.tokenProvider(),
    getMinChars: () => this.minChars,
    getDebounceMs: () => this.debounceMs,
    count: 7,
    bounds: { from: 'city', to: 'settlement' },
    destroyRef: this.destroyRef,
    onSelect: (suggestion) => {
      const cityName = (suggestion.data?.['city'] as string | undefined)
        ?? (suggestion.data?.['settlement'] as string | undefined)
        ?? suggestion.value
      this.addr.inputValue.set(cityName)
      this.control()?.setValue(cityName)
    },
  })

  constructor() {
    super()
    effect((onCleanup) => {
      const ctrl = this.control()
      if (!ctrl) {
        return
      }
      const sync = () => {
        const value = typeof ctrl.value === 'string' ? ctrl.value : ''
        if (value && value !== this.addr.inputValue()) {
          this.addr.inputValue.set(value)
        }
      }
      sync()
      const subscription = ctrl.events.subscribe(sync)
      onCleanup(() => subscription.unsubscribe())
    })
  }

  ngAfterViewInit(): void {
    if (this.containerRef) {
      this.addr.attachClickOutside(this.containerRef.nativeElement)
    }
  }

  protected onInput(event: Event, ctrl: { setValue: (value: string) => void }): void {
    const value = (event.target as HTMLInputElement).value
    this.addr.handleInput(value)
    if (!value) {
      ctrl.setValue('')
    }
  }

  protected onBlur(ctrl: { value: unknown; setValue: (value: string) => void; markAsTouched: () => void }): void {
    if (this.addr.inputValue() && this.addr.inputValue() !== ctrl.value) {
      ctrl.setValue(this.addr.inputValue())
    }
    ctrl.markAsTouched()
  }

  protected onSuggestionMousedown(event: Event, suggestion: AddressSuggestion): void {
    event.preventDefault()
    this.addr.select(suggestion)
  }
}
