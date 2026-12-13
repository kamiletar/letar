import { Component, signal } from '@angular/core'
import type {
  CreatedOption,
  LoadOptionsFn,
  LoadSelectedFn,
  SelectionActionContext,
  UpdatedOption,
} from '@letar/forms-core/uikit'
import { z } from 'zod'
import { AppFormComponent } from '../core/app-form.component'
import { FieldComboboxComponent, type FieldComboboxOption } from '../fields/field-combobox.component'
import { FieldStringComponent } from '../fields/field-string.component'

@Component({
  standalone: true,
  imports: [AppFormComponent, FieldComboboxComponent, FieldStringComponent],
  template: `
    <letar-app-form [schema]="schema" [initialValue]="initialValue">
      <letar-field-string name="country" label="Страна" />
      <letar-field-combobox name="city" label="Город"
        [options]="options()" [loadOptions]="loadOptions" [loadSelected]="loadSelected"
        [debounce]="debounce" [minChars]="minChars" [renderValue]="renderValue"
        [onCreate]="onCreate" [onUpdate]="onUpdate" [dependsOn]="dependsOn" [onLoadError]="onLoadError"
      >
        <ng-template #optionTemplate let-option let-state="state">
          <b class="custom-option" [class.active]="state.active">{{ option.label }}</b>
        </ng-template>
      </letar-field-combobox>
    </letar-app-form>
  `,
})
export class FieldComboboxHostComponent {
  schema = z.object({ country: z.string().meta({ ui: { title: 'Страна' } }), city: z.string() })
  initialValue = { country: '', city: '' }
  options = signal<FieldComboboxOption[]>([
    { value: 'msk', label: 'Москва', group: 'Центр', description: 'Столица' },
    { value: 'spb', label: 'Санкт-Петербург', group: 'Северо-Запад', disabled: true },
    { value: 'sp', label: 'Сергиев Посад', group: 'Центр', pending: true },
    { value: 'psk', label: 'Псков', group: 'Северо-Запад' },
  ])
  loadOptions?: LoadOptionsFn<FieldComboboxOption>
  loadSelected?: LoadSelectedFn<FieldComboboxOption>
  onLoadError?: (error: unknown) => void
  minChars?: number
  debounce = 0
  dependsOn?: string
  renderValue?: (option: FieldComboboxOption) => string
  onCreate?: (search: string, context: SelectionActionContext) => Promise<CreatedOption | null>
  onUpdate?: (option: FieldComboboxOption, context: SelectionActionContext) => Promise<UpdatedOption | null>
}
