import { Component } from '@angular/core'
import { ReactiveFormsModule } from '@angular/forms'
import type { AddressProvider } from '@letar/forms-core/address'
import { editIntentValueSchema, emptyEditIntentValue } from '@letar/forms-core/edit-intent'
import { z } from 'zod'
import { AppFormComponent } from '../core/app-form.component'
import { FieldCityComponent } from '../fields/field-city.component'
import { FieldEditIntentComponent } from '../fields/field-edit-intent.component'

@Component({
  standalone: true,
  imports: [AppFormComponent, FieldCityComponent, FieldEditIntentComponent, ReactiveFormsModule],
  template: `
    <letar-app-form [schema]="schema" [initialValue]="initialValue" (formSubmit)="submitted = $event">
      <letar-field-city name="city" [source]="source" [provider]="provider" [limit]="1"
        [allowOther]="allowOther" otherLabel="Другой город" [debounceMs]="0" />
      <letar-field-edit-intent name="secret" displayValue="••••1234" [emptyValue]="''" [disabled]="disabled">
        <ng-template #editTemplate let-draft>
          <input type="password" aria-label="Новый ключ" autocomplete="new-password" [formControl]="draft" />
        </ng-template>
      </letar-field-edit-intent>
    </letar-app-form>
  `,
})
export class CityEditIntentHostComponent {
  readonly schema = z.object({
    city: z.string().meta({ ui: { title: 'Город' } }),
    secret: editIntentValueSchema(z.string().min(5, 'Введите минимум пять символов'))
      .meta({ ui: { title: 'Ключ' } }),
  })
  initialValue = { city: '', secret: emptyEditIntentValue<string>() }
  source?: 'provider' | 'dictionary'
  provider?: AddressProvider
  allowOther = false
  disabled = false
  submitted?: Record<string, unknown>
}
